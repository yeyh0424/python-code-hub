"""Zzurvanaes administrator bootstrap CLI.

Usage (from the project directory, with the project virtualenv):

    python manage.py create-admin
    python manage.py create-admin --username ops
    python manage.py promote alice
    python manage.py demote ops
    python manage.py reset-admin-password admin
    python manage.py list-admins
    python manage.py seed-examples

Passwords are generated locally and written to ``data/admin-credentials.txt``
with an owner-only ACL on Windows. The password is never printed to stdout.
The seed command is idempotent and does not print any credentials.
"""

from __future__ import annotations

import argparse
import getpass
import os
import re
import secrets
import string
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

import db
import library_examples
import official_examples
import security

USERNAME_RE = re.compile(r"^[A-Za-z0-9_-]{3,32}$")
CREDENTIALS_PATH = db.DATA_DIR / "admin-credentials.txt"
PASSWORD_ALPHABET = (
    string.ascii_uppercase
    + string.ascii_lowercase
    + string.digits
    + "!@#$%^&*-_=+"
)


def generate_password(length: int = 20) -> str:
    chars = [
        secrets.choice(string.ascii_uppercase),
        secrets.choice(string.ascii_lowercase),
        secrets.choice(string.digits),
        secrets.choice("!@#$%^&*-_=+"),
    ]
    chars.extend(secrets.choice(PASSWORD_ALPHABET) for _ in range(length - 4))
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)


def restrict_file(path: Path) -> str | None:
    """Best-effort owner-only permissions; returns a warning on failure."""
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass
    if os.name != "nt":
        return None
    user = os.environ.get("USERNAME") or getpass.getuser()
    try:
        subprocess.run(
            [
                "icacls",
                str(path),
                "/inheritance:r",
                "/grant:r",
                f"{user}:F",
            ],
            check=True,
            capture_output=True,
            text=True,
        )
    except (OSError, subprocess.CalledProcessError) as error:
        return f"Could not apply a Windows owner-only ACL: {error}"
    return None


def write_credentials(username: str, password: str) -> tuple[Path, str | None]:
    CREDENTIALS_PATH.parent.mkdir(parents=True, exist_ok=True)
    created = datetime.now(timezone.utc).astimezone().isoformat(
        timespec="seconds"
    )
    content = (
        "Zzurvanaes administrator credentials\n"
        "=====================================\n"
        f"Username: {username}\n"
        f"Password: {password}\n"
        f"Created:  {created}\n"
        "\n"
        "Sign in at https://zzurvanaes.info/?login=1&next=%2Fadmin\n"
        "Keep this file private. Delete it after saving the password in a "
        "password manager.\n"
    )
    CREDENTIALS_PATH.write_text(content, encoding="utf-8")
    return CREDENTIALS_PATH, restrict_file(CREDENTIALS_PATH)


def validate_username(username: str) -> str:
    if not USERNAME_RE.fullmatch(username or ""):
        raise SystemExit(
            "Username must be 3-32 characters: letters, numbers, _ or -."
        )
    return username


def find_user(username: str) -> dict:
    row = db.find_user_by_username(username)
    if row is None:
        raise SystemExit(f"User '{username}' was not found.")
    return {
        "id": row["id"],
        "username": row["username"],
        "role": row["role"],
        "status": row["status"],
    }


def cmd_create_admin(args: argparse.Namespace) -> int:
    username = validate_username(args.username)
    existing = db.find_user_by_username(username)
    if existing is not None:
        raise SystemExit(
            f"User '{username}' already exists. "
            "Use promote or reset-admin-password instead."
        )
    password = generate_password()
    db.create_user(username, security.hash_password(password), role="admin")
    path, warning = write_credentials(username, password)
    print(f"Administrator '{username}' created.")
    print(f"One-time password file: {path}")
    if warning:
        print("WARNING: " + warning, file=sys.stderr)
    print("The password was not printed. Open the file to read it.")
    print("Delete the file after storing the password safely.")
    return 0


def cmd_promote(args: argparse.Namespace) -> int:
    user = find_user(validate_username(args.username))
    if user["role"] == "admin":
        print(f"'{user['username']}' is already an administrator.")
        return 0
    db.set_user_role(user["id"], "admin")
    print(f"'{user['username']}' is now an administrator.")
    return 0


def cmd_demote(args: argparse.Namespace) -> int:
    user = find_user(validate_username(args.username))
    if user["role"] != "admin":
        print(f"'{user['username']}' is not an administrator.")
        return 0
    if user["status"] == "active" and db.count_active_admins(user["id"]) == 0:
        raise SystemExit(
            "Refusing to remove the last active administrator."
        )
    db.set_user_role(user["id"], "user")
    print(f"'{user['username']}' is no longer an administrator.")
    return 0


def cmd_reset_password(args: argparse.Namespace) -> int:
    user = find_user(validate_username(args.username))
    if user["role"] != "admin":
        raise SystemExit(
            f"'{user['username']}' is not an administrator. "
            "Refusing to reset its password here."
        )
    password = generate_password()
    db.change_password(user["id"], security.hash_password(password), None)
    path, warning = write_credentials(user["username"], password)
    print(f"Password reset for administrator '{user['username']}'.")
    print(f"One-time password file: {path}")
    if warning:
        print("WARNING: " + warning, file=sys.stderr)
    print("All sessions for this account were revoked.")
    print("Delete the file after storing the password safely.")
    return 0


def cmd_list_admins(_args: argparse.Namespace) -> int:
    admins = db.list_admin_users("", "all", "admin", 1000, 0)[0]
    if not admins:
        print("No administrator accounts.")
        return 0
    for row in admins:
        print(
            f"#{row['id']:<4} {row['username']:<24} "
            f"{row['status']:<8} created {row['created_at']}"
        )
    return 0


def cmd_seed_examples(_args: argparse.Namespace) -> int:
    try:
        result = official_examples.seed_examples()
    except RuntimeError as error:
        raise SystemExit(str(error)) from error
    print(
        "Official examples for '{author}': {total} total, "
        "{created} created, {updated} updated, {unchanged} unchanged.".format(
            **result
        )
    )
    print("Share URLs keep their stable public IDs.")
    return 0


def cmd_seed_library(_args: argparse.Namespace) -> int:
    try:
        result = library_examples.seed_library()
    except (RuntimeError, ValueError) as error:
        raise SystemExit(str(error)) from error
    print(
        "Library examples for '{author}': {total} total, "
        "{created} created, {updated} updated, {unchanged} unchanged.".format(
            **result
        )
    )
    print("Share URLs keep their stable public IDs.")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Maintain Zzurvanaes accounts and curated examples."
    )
    subparsers = parser.add_subparsers(dest="command", required=True)

    create = subparsers.add_parser(
        "create-admin", help="create an administrator with a random password"
    )
    create.add_argument("--username", default="admin")
    create.set_defaults(func=cmd_create_admin)

    promote = subparsers.add_parser(
        "promote", help="make an existing account an administrator"
    )
    promote.add_argument("username")
    promote.set_defaults(func=cmd_promote)

    demote = subparsers.add_parser(
        "demote", help="remove administrator rights from an account"
    )
    demote.add_argument("username")
    demote.set_defaults(func=cmd_demote)

    reset = subparsers.add_parser(
        "reset-admin-password",
        help="generate a new password for an administrator",
    )
    reset.add_argument("username")
    reset.set_defaults(func=cmd_reset_password)

    listing = subparsers.add_parser("list-admins", help="list administrators")
    listing.set_defaults(func=cmd_list_admins)

    seed = subparsers.add_parser(
        "seed-examples",
        help="insert or update the curated official Python examples",
    )
    seed.set_defaults(func=cmd_seed_examples)

    library = subparsers.add_parser(
        "seed-library",
        help="insert or update the curated public library examples",
    )
    library.set_defaults(func=cmd_seed_library)
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    db.init_db()
    return int(args.func(args))


if __name__ == "__main__":
    raise SystemExit(main())
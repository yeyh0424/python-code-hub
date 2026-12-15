"""Zzurvanaes official Python examples.

The examples are seeded into the public library by ``manage.py seed-examples``.
Every example has a stable ``official_key`` and ``public_id`` so re-seeding
updates its content without breaking existing share links, views or copies.
"""

from __future__ import annotations

import secrets
import textwrap
from datetime import datetime, timedelta, timezone

import db
import security

OFFICIAL_USERNAME = "zzurvanaes"


def _code(source: str) -> str:
    return textwrap.dedent(source).strip() + "\n"


EXAMPLES = (
    {
        "official_key": "mandelbrot-fractal",
        "public_id": "mandelbrot-fractal",
        "title": "曼德博集合：分形与复平面",
        "description": (
            "用 NumPy 向量化迭代 24 万像素，再由 Matplotlib 绘制曼德博集合；"
            "调整坐标范围和迭代次数即可探索分形细节。"
        ),
        "tags": ["numpy", "matplotlib", "fractal", "math"],
        "code": _code(
            """
            # 曼德博集合：对每个像素对应的复数 c，反复计算 z = z² + c。
            # 若 |z| 超过 2，这个点一定会逃逸；迭代越久说明它越接近集合内部。
            # 可调参数：WIDTH / HEIGHT、MAX_ITER，以及 X/Y 的显示范围。

            import numpy as np
            import matplotlib.pyplot as plt

            WIDTH, HEIGHT = 600, 400
            MAX_ITER = 80
            X_MIN, X_MAX = -2.1, 0.8
            Y_MIN, Y_MAX = -1.25, 1.25

            # 1. 为每个像素构造复数 c，并初始化 z 和逃逸计数。
            xs = np.linspace(X_MIN, X_MAX, WIDTH)
            ys = np.linspace(Y_MIN, Y_MAX, HEIGHT)
            real, imag = np.meshgrid(xs, ys)
            c = real + 1j * imag

            z = np.zeros_like(c)
            escape = np.zeros(c.shape, dtype=np.int16)
            active = np.ones(c.shape, dtype=bool)

            # 2. 只继续迭代尚未逃逸的点，避免重复计算已经发散的区域。
            for iteration in range(1, MAX_ITER + 1):
                z[active] = z[active] * z[active] + c[active]
                escaped = active & (np.abs(z) > 2.0)
                escape[escaped] = iteration
                active &= ~escaped
                if not active.any():
                    break

            # 一直没有逃逸的点视为集合内部，用最大迭代数标记。
            escape[active] = MAX_ITER

            # 3. 用细密的颜色阶跃绘制分形，并显示颜色含义。
            fig, ax = plt.subplots(figsize=(8, 5.2), facecolor="#0b0e14")
            image = ax.imshow(
                escape,
                extent=(X_MIN, X_MAX, Y_MIN, Y_MAX),
                origin="lower",
                cmap="twilight_shifted",
                interpolation="bilinear",
            )
            ax.set_title("Mandelbrot Set · z = z² + c", color="#e8eef9", pad=12)
            ax.set_xlabel("Re(c)")
            ax.set_ylabel("Im(c)")
            fig.colorbar(image, ax=ax, label="iterations to escape")
            fig.tight_layout()

            print(f"画布: {WIDTH} × {HEIGHT} 像素")
            print(f"最大迭代次数: {MAX_ITER}")
            print(f"逃逸像素: {int((escape < MAX_ITER).sum()):,} / {escape.size:,}")
            print("探索提示：把 X_MIN/X_MAX 改到 -0.75 ~ -0.72，可放大海马谷。")
            """
        ),
    },
    {
        "official_key": "game-of-life",
        "public_id": "game-of-life",
        "title": "康威生命游戏：环形网格演化",
        "description": (
            "实现康威生命游戏的 B3/S23 规则，滑翔机与闪烁器在环形网格上连续演化，"
            "输出每一代种群并检测整体循环。"
        ),
        "tags": ["algorithm", "simulation", "grid"],
        "code": _code(
            """
            # 康威生命游戏（B3/S23）：
            # - 活细胞周围有 2 或 3 个活邻居时继续存活；
            # - 死细胞周围恰好有 3 个活邻居时复活；
            # - 其余情况死亡。
            # 本示例使用环形边界，并在每一代后检测整体图案是否循环。

            WIDTH, HEIGHT = 28, 14
            GENERATIONS = 10

            def empty_grid():
                return [[0] * WIDTH for _ in range(HEIGHT)]

            def put(grid, pattern, x, y):
                for row, line in enumerate(pattern):
                    for col, cell in enumerate(line):
                        if cell == "#":
                            grid[(y + row) % HEIGHT][(x + col) % WIDTH] = 1

            def neighbors(grid, x, y):
                total = 0
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        if dx == 0 and dy == 0:
                            continue
                        total += grid[(y + dy) % HEIGHT][(x + dx) % WIDTH]
                return total

            def evolve(grid):
                next_grid = empty_grid()
                for y in range(HEIGHT):
                    for x in range(WIDTH):
                        count = neighbors(grid, x, y)
                        if grid[y][x]:
                            next_grid[y][x] = 1 if count in (2, 3) else 0
                        else:
                            next_grid[y][x] = 1 if count == 3 else 0
                return next_grid

            def signature(grid):
                return tuple(tuple(row) for row in grid)

            def draw(generation, grid):
                population = sum(map(sum, grid))
                print(f"\\n第 {generation:02d} 代 · 存活 {population}")
                for row in grid:
                    print("".join("■" if cell else "·" for cell in row))

            # 三个经典图案：滑翔机会移动，闪烁器周期为 2，方块保持静止。
            grid = empty_grid()
            put(grid, [".#.", "..#", "###"], 2, 2)
            put(grid, ["###"], 20, 6)
            put(grid, ["##", "##"], 11, 10)

            seen = {}
            period = None
            for generation in range(GENERATIONS):
                draw(generation, grid)
                marker = signature(grid)
                if marker in seen:
                    period = generation - seen[marker]
                    print(f"检测到周期循环：第 {seen[marker]} 代与第 {generation} 代相同。")
                    break
                seen[marker] = generation
                grid = evolve(grid)

            if period is None:
                print("\\n10 代内未出现整体重复：滑翔机仍在环形网格上移动。")
            """
        ),
    },
    {
        "official_key": "eight-queens",
        "public_id": "eight-queens",
        "title": "八皇后：位掩码回溯",
        "description": (
            "用位掩码记录列与两条对角线的冲突，回溯求出八皇后全部 92 个解，"
            "并打印前三个棋盘的布局与搜索耗时。"
        ),
        "tags": ["algorithm", "backtracking", "bitmask"],
        "code": _code(
            """
            # 八皇后：在 8×8 棋盘上放置 8 个皇后，使它们不能互相攻击。
            # 每一行只放一个皇后，用三个整数位掩码分别记录：
            # - 已经被占用的列；
            # - 两条对角线在下一行会覆盖到的位置。
            # 位运算让冲突检测变成 O(1)，回溯过程非常快。

            import time

            N = 8
            FULL = (1 << N) - 1
            solutions = []
            queens = []
            nodes = 0

            def solve(row, columns, diag_left, diag_right):
                global nodes
                if row == N:
                    solutions.append(queens.copy())
                    return

                # 1 表示可以放置，0 表示被列或对角线攻击。
                available = FULL & ~(columns | diag_left | diag_right)
                while available:
                    bit = available & -available
                    available ^= bit
                    column = bit.bit_length() - 1
                    nodes += 1

                    queens.append(column)
                    solve(
                        row + 1,
                        columns | bit,
                        (diag_left | bit) << 1,
                        (diag_right | bit) >> 1,
                    )
                    queens.pop()  # 回溯：撤销这一行的选择

            def render(solution):
                for row in range(N):
                    print(" ".join("Q" if col == solution[row] else "." for col in range(N)))

            started = time.perf_counter()
            solve(0, 0, 0, 0)
            elapsed = time.perf_counter() - started

            print(f"八皇后共有 {len(solutions)} 个解（搜索节点 {nodes:,} 次）。")
            print(f"纯回溯耗时约 {elapsed * 1000:.1f} ms。")
            for index, solution in enumerate(solutions[:3], start=1):
                print(f"\\n第 {index} 个解（每行皇后所在的列号）：{solution}")
                render(solution)
            """
        ),
    },
    {
        "official_key": "dijkstra-grid",
        "public_id": "dijkstra-grid",
        "title": "Dijkstra 最短路径：数字地形",
        "description": (
            "把 8×12 数字地形视为带权图，用 heapq 实现 Dijkstra 算法，"
            "输出最低代价路线，并在地图上用 * 标出路径。"
        ),
        "tags": ["algorithm", "graph", "heapq"],
        "code": _code(
            """
            # 数字地形中每个格子是进入它的代价（1 便宜，9 昂贵）。
            # 只能上下左右移动；用 Dijkstra 求从 S 到 E 的最低总代价路线。

            from heapq import heappop, heappush

            terrain = [
                "111111111111",
                "191111111191",
                "111999991111",
                "111911191111",
                "111911191111",
                "111999991111",
                "191111111191",
                "111111111111",
            ]
            ROWS, COLS = len(terrain), len(terrain[0])
            START, GOAL = (0, 0), (ROWS - 1, COLS - 1)
            INF = float("inf")

            distance = [[INF] * COLS for _ in range(ROWS)]
            previous = [[None] * COLS for _ in range(ROWS)]
            distance[START[0]][START[1]] = 0

            heap = [(0, START[0], START[1])]
            while heap:
                cost, row, col = heappop(heap)
                if cost != distance[row][col]:
                    continue  # 旧队列项，已被更短路径替代
                if (row, col) == GOAL:
                    break

                for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nr, nc = row + dr, col + dc
                    if not (0 <= nr < ROWS and 0 <= nc < COLS):
                        continue
                    step_cost = int(terrain[nr][nc])
                    new_cost = cost + step_cost
                    if new_cost < distance[nr][nc]:
                        distance[nr][nc] = new_cost
                        previous[nr][nc] = (row, col)
                        heappush(heap, (new_cost, nr, nc))

            if distance[GOAL[0]][GOAL[1]] == INF:
                print("目标不可达。")
            else:
                # 从终点沿 previous 反向走回起点，得到完整路径。
                path = []
                current = GOAL
                while current is not None:
                    path.append(current)
                    current = previous[current[0]][current[1]]
                path.reverse()
                path_cells = set(path)

                print(f"最低总代价: {distance[GOAL[0]][GOAL[1]]}")
                print(f"路径步数: {len(path) - 1}（包含起点）")
                print("地图中的 * 表示最短路线：\\n")
                for row in range(ROWS):
                    line = []
                    for col in range(COLS):
                        if (row, col) == START:
                            line.append("S")
                        elif (row, col) == GOAL:
                            line.append("E")
                        elif (row, col) in path_cells:
                            line.append("*")
                        else:
                            line.append(terrain[row][col])
                    print("".join(line))
            """
        ),
    },
    {
        "official_key": "monte-carlo-pi",
        "public_id": "monte-carlo-pi",
        "title": "蒙特卡洛方法估计圆周率",
        "description": (
            "向正方形随机投点 25 万次，通过圆内点的比例估计圆周率，"
            "并用 Matplotlib 绘制收敛曲线与圆内/圆外散点分布。"
        ),
        "tags": ["numpy", "matplotlib", "statistics", "math"],
        "code": _code(
            """
            # 蒙特卡洛估计 π：
            # 在边长为 1 的正方形内随机撒点，落进 1/4 圆内的概率是 π/4。
            # 因此 π ≈ 4 × 圆内点数 / 总点数。样本越多，估计通常越接近真实值。

            import numpy as np
            import matplotlib.pyplot as plt

            rng = np.random.default_rng(2026)
            TOTAL = 250_000
            BATCH = 2_500

            points = rng.random((TOTAL, 2))
            inside = points[:, 0] ** 2 + points[:, 1] ** 2 <= 1.0

            # 按批次累计，画出估计值如何逐渐收敛到 π。
            batch_ends = np.arange(BATCH, TOTAL + 1, BATCH)
            cumulative_inside = np.cumsum(inside)
            estimates = cumulative_inside[batch_ends - 1] / batch_ends * 4.0
            final_estimate = cumulative_inside[-1] / TOTAL * 4.0

            fig, (left, right) = plt.subplots(1, 2, figsize=(10, 4.4))
            left.plot(batch_ends, estimates, color="#4cc2ff", linewidth=1.6)
            left.axhline(np.pi, color="#ffb347", linestyle="--", label="π")
            left.set_title("Monte Carlo π estimate")
            left.set_xlabel("samples")
            left.set_ylabel("estimate")
            left.legend()

            # 只画前 4000 个点，避免散点图过密。
            view = points[:4000]
            view_inside = inside[:4000]
            right.scatter(view[view_inside, 0], view[view_inside, 1], s=4, color="#4cc2ff")
            right.scatter(view[~view_inside, 0], view[~view_inside, 1], s=4, color="#ff7b8a")
            right.add_patch(plt.Circle((0, 0), 1, fill=False, color="#ffb347", linewidth=1.5))
            right.set_xlim(0, 1)
            right.set_ylim(0, 1)
            right.set_aspect("equal")
            right.set_title("First 4,000 samples")
            fig.tight_layout()

            print(f"样本数: {TOTAL:,}")
            print(f"圆内点数: {int(cumulative_inside[-1]):,}")
            print(f"π 的估计值: {final_estimate:.6f}")
            print(f"绝对误差: {abs(final_estimate - np.pi):.6f}")
            """
        ),
    },
    {
        "official_key": "sudoku-solver",
        "public_id": "sudoku-solver",
        "title": "数独求解器：MRV + 位掩码",
        "description": (
            "使用最少候选数优先（MRV）策略与位掩码剪枝加速数独回溯，"
            "输出完整答案、搜索节点数和解题耗时。"
        ),
        "tags": ["algorithm", "backtracking", "puzzle"],
        "code": _code(
            """
            # 数独求解器：
            # 1. 用三个位掩码记录每行、每列、每个 3×3 宫已经出现的数字；
            # 2. 每次选择候选数最少的空格（MRV），显著减少无效搜索；
            # 3. 回溯填数，失败就撤销上一步。

            import time

            PUZZLE = [
                [5, 3, 0, 0, 7, 0, 0, 0, 0],
                [6, 0, 0, 1, 9, 5, 0, 0, 0],
                [0, 9, 8, 0, 0, 0, 0, 6, 0],
                [8, 0, 0, 0, 6, 0, 0, 0, 3],
                [4, 0, 0, 8, 0, 3, 0, 0, 1],
                [7, 0, 0, 0, 2, 0, 0, 0, 6],
                [0, 6, 0, 0, 0, 0, 2, 8, 0],
                [0, 0, 0, 4, 1, 9, 0, 0, 5],
                [0, 0, 0, 0, 8, 0, 0, 7, 9],
            ]

            grid = [row[:] for row in PUZZLE]
            FULL = (1 << 9) - 1
            row_mask = [0] * 9
            col_mask = [0] * 9
            box_mask = [0] * 9
            nodes = 0

            def box_index(row, col):
                return row // 3 * 3 + col // 3

            # 把题目的已知数字写入掩码。
            for row in range(9):
                for col in range(9):
                    digit = grid[row][col]
                    if digit:
                        bit = 1 << (digit - 1)
                        row_mask[row] |= bit
                        col_mask[col] |= bit
                        box_mask[box_index(row, col)] |= bit

            def candidates(row, col):
                used = (
                    row_mask[row]
                    | col_mask[col]
                    | box_mask[box_index(row, col)]
                )
                return FULL & ~used

            def solve():
                global nodes

                # MRV：在所有空格中挑候选数最少的那个。
                best_row = best_col = -1
                best_mask = 0
                best_count = 10
                for row in range(9):
                    for col in range(9):
                        if grid[row][col]:
                            continue
                        mask = candidates(row, col)
                        count = mask.bit_count()
                        if count == 0:
                            return False
                        if count < best_count:
                            best_row, best_col = row, col
                            best_mask = mask
                            best_count = count

                if best_row == -1:
                    return True  # 没有空格，数独完成

                nodes += 1
                while best_mask:
                    bit = best_mask & -best_mask
                    best_mask ^= bit
                    digit = bit.bit_length()
                    box = box_index(best_row, best_col)

                    grid[best_row][best_col] = digit
                    row_mask[best_row] |= bit
                    col_mask[best_col] |= bit
                    box_mask[box] |= bit

                    if solve():
                        return True

                    # 回溯：撤销当前选择，尝试下一个候选数字。
                    grid[best_row][best_col] = 0
                    row_mask[best_row] &= ~bit
                    col_mask[best_col] &= ~bit
                    box_mask[box] &= ~bit
                return False

            def show(title, board):
                print(f"\\n{title}")
                for row in range(9):
                    line = []
                    for col in range(9):
                        line.append(str(board[row][col]) if board[row][col] else "·")
                        if col in (2, 5):
                            line.append("│")
                    print(" ".join(line))
                    if row in (2, 5):
                        print("──────┼───────┼──────")

            show("题目", PUZZLE)
            started = time.perf_counter()
            solved = solve()
            elapsed = time.perf_counter() - started
            if solved:
                show("答案", grid)
                print(f"\\n搜索节点: {nodes:,}，耗时约 {elapsed * 1000:.1f} ms。")
            else:
                print("这个数独无解。")
            """
        ),
    },
)


def seed_examples() -> dict[str, object]:
    """Insert or update the official examples. Safe to run repeatedly."""
    db.init_db()
    base_time = datetime.now(timezone.utc)
    created = 0
    updated = 0
    unchanged = 0

    with db.connect() as conn:
        author = conn.execute(
            "SELECT id, is_official FROM users WHERE username = ?",
            (OFFICIAL_USERNAME,),
        ).fetchone()
        if author is None:
            author_id = int(
                conn.execute(
                    """
                    INSERT INTO users
                        (username, password_hash, created_at, role, status,
                         is_official)
                    VALUES (?, ?, ?, 'user', 'active', 1)
                    """,
                    (
                        OFFICIAL_USERNAME,
                        security.hash_password(secrets.token_urlsafe(32)),
                        db.utcnow(),
                    ),
                ).lastrowid
            )
        elif not author["is_official"]:
            raise RuntimeError(
                "The username 'zzurvanaes' already belongs to a normal "
                "account; refusing to take it over."
            )
        else:
            author_id = int(author["id"])

        for index, example in enumerate(EXAMPLES):
            key = example["official_key"]
            try:
                compile(example["code"], key, "exec")
            except SyntaxError as error:
                raise RuntimeError(
                    f"Official example '{key}' has invalid Python: {error}"
                ) from error

            tags = db.serialize_tags(list(example["tags"]))
            created_at = (base_time - timedelta(seconds=index)).isoformat(
                timespec="seconds"
            )
            existing = conn.execute(
                """
                SELECT id, public_id, title, code, description, tags,
                       is_public, user_id
                FROM snippets
                WHERE official_key = ?
                """,
                (key,),
            ).fetchone()

            if existing is None:
                public_id = example["public_id"]
                clash = conn.execute(
                    "SELECT 1 FROM snippets WHERE public_id = ?",
                    (public_id,),
                ).fetchone()
                if clash is not None:
                    raise RuntimeError(
                        f"Public id '{public_id}' is already used by another "
                        "snippet; choose a different official example id."
                    )
                conn.execute(
                    """
                    INSERT INTO snippets
                        (user_id, public_id, title, description, code,
                         is_public, tags, official_key, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
                    """,
                    (
                        author_id,
                        public_id,
                        example["title"],
                        example["description"],
                        example["code"],
                        tags,
                        key,
                        created_at,
                        created_at,
                    ),
                )
                created += 1
                continue

            public_id = existing["public_id"] or example["public_id"]
            if public_id != existing["public_id"]:
                clash = conn.execute(
                    "SELECT 1 FROM snippets WHERE public_id = ? AND id <> ?",
                    (public_id, existing["id"]),
                ).fetchone()
                if clash is not None:
                    raise RuntimeError(
                        f"Public id '{public_id}' is already used by another "
                        "snippet; cannot repair official example."
                    )

            changed = (
                existing["title"] != example["title"]
                or existing["code"] != example["code"]
                or existing["description"] != example["description"]
                or existing["tags"] != tags
                or existing["is_public"] != 1
                or existing["user_id"] != author_id
                or existing["public_id"] != public_id
            )
            if changed:
                conn.execute(
                    """
                    UPDATE snippets
                    SET user_id = ?, public_id = ?, title = ?, description = ?,
                        code = ?, is_public = 1, tags = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        author_id,
                        public_id,
                        example["title"],
                        example["description"],
                        example["code"],
                        tags,
                        created_at,
                        existing["id"],
                    ),
                )
                updated += 1
            else:
                unchanged += 1

    return {
        "author": OFFICIAL_USERNAME,
        "total": len(EXAMPLES),
        "created": created,
        "updated": updated,
        "unchanged": unchanged,
    }
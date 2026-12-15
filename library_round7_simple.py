"""Twenty additional beginner-friendly examples for the public library.

These extend the 50 beginner entries in ``library_simple.py``.  They use only
the standard library and remain short enough for the browser kernel.
"""

from __future__ import annotations

from library_common import make_example


def _ex(
    key: str,
    title: str,
    description: str,
    tags: list[str],
    source: str,
) -> dict[str, object]:
    return make_example(
        key,
        title,
        description,
        tags,
        source,
        difficulty="beginner",
    )


SIMPLE_EXAMPLES_ROUND7 = (
    _ex(
        "lib-simple-051-roman-numerals",
        "罗马数字：转换与还原",
        "用贪心匹配把整数写成罗马数字，再从右向左处理减法规则还原数值。",
        ["numbers", "strings", "functions"],
        """
        ROMAN_TABLE = [
            (1000, "M"), (900, "CM"), (500, "D"), (400, "CD"),
            (100, "C"), (90, "XC"), (50, "L"), (40, "XL"),
            (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I"),
        ]

        def to_roman(number):
            if not 0 < number < 4000:
                raise ValueError("只支持 1 到 3999")
            parts = []
            for value, symbol in ROMAN_TABLE:
                while number >= value:
                    parts.append(symbol)
                    number -= value
            return "".join(parts)

        def from_roman(text):
            values = {"I": 1, "V": 5, "X": 10, "L": 50,
                      "C": 100, "D": 500, "M": 1000}
            total = 0
            previous = 0
            for character in reversed(text.upper()):
                value = values[character]
                if value < previous:
                    total -= value
                else:
                    total += value
                    previous = value
            return total

        for year in (4, 9, 40, 1987, 2026, 3999):
            roman = to_roman(year)
            print(f"{year:>4} -> {roman:<12} -> {from_roman(roman)}")

        try:
            to_roman(4000)
        except ValueError as error:
            print("无效输入:", error)
        """,
    ),
    _ex(
        "lib-simple-052-base-conversion",
        "进制转换：二进制、八进制与十六进制",
        "手写任意 2–36 进制的转换函数，并观察位运算、bit_count 与 bit_length。",
        ["numbers", "binary", "functions"],
        """
        DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"

        def to_base(value, base):
            if not 2 <= base <= 36:
                raise ValueError("base 必须在 2 到 36 之间")
            if value == 0:
                return "0"
            digits = []
            while value:
                value, remainder = divmod(value, base)
                digits.append(DIGITS[remainder])
            return "".join(reversed(digits))

        def from_base(text, base):
            result = 0
            for character in text.upper():
                result = result * base + DIGITS.index(character)
            return result

        for value in (10, 42, 255, 1024):
            print(
                f"{value:>4}  二进制 {to_base(value, 2):<13} "
                f"八进制 {to_base(value, 8):<6} "
                f"十六进制 {to_base(value, 16)}"
            )

        print("42 的八位二进制:", f"{42:08b}")
        print("42 的最低四位:", bin(42 & 0b1111))
        print("42 置位第三位:", 42 | (1 << 3))
        print("42 的二进制位数:", (42).bit_length())
        print("二进制 101010 还原:", from_base("101010", 2))
        """,
    ),
    _ex(
        "lib-simple-053-bmi-calculator",
        "BMI 计算器：函数与区间判断",
        "根据身高和体重计算 BMI，使用阈值函数给出分类并格式化输出结果。",
        ["numbers", "functions", "health"],
        """
        def bmi(weight_kg, height_cm):
            height_m = height_cm / 100
            return weight_kg / (height_m ** 2)

        def category(value):
            if value < 18.5:
                return "偏瘦"
            if value < 24:
                return "正常"
            if value < 28:
                return "偏重"
            return "肥胖"

        people = [
            ("林小舟", 62, 172),
            ("陈可", 45, 165),
            ("周远", 82, 178),
        ]

        for name, weight, height in people:
            value = bmi(weight, height)
            print(f"{name}: 身高 {height} cm，体重 {weight} kg")
            print(f"  BMI = {value:.1f}，分类：{category(value)}")

        print("健康范围参考:", category(bmi(65, 173)))
        """,
    ),
    _ex(
        "lib-simple-054-shopping-cart",
        "购物车：小计、折扣与合计",
        "遍历商品字典计算每行小计，应用单品折扣并按分类汇总金额。",
        ["lists", "dicts", "functions"],
        """
        cart = [
            {"name": "机械键盘", "price": 399.0, "quantity": 1, "discount": 0.1},
            {"name": "USB-C 线", "price": 39.0, "quantity": 3, "discount": 0.0},
            {"name": "显示器支架", "price": 159.0, "quantity": 2, "discount": 0.05},
        ]

        def line_total(item):
            return round(
                item["price"] * item["quantity"] * (1 - item["discount"]), 2
            )

        by_name = {}
        for item in cart:
            total = line_total(item)
            by_name[item["name"]] = total
            print(
                f"{item['name']:<8} {item['price']:>7.2f} × {item['quantity']} "
                f"= {total:>8.2f}"
            )

        subtotal = sum(by_name.values())
        print("商品小计:", f"{subtotal:.2f}")
        print("优惠合计:", f"{sum(item['price'] * item['quantity'] - by_name[item['name']] for item in cart):.2f}")
        print("应付合计:", f"{subtotal:.2f}")
        """,
    ),
    _ex(
        "lib-simple-055-calendar-grid",
        "日历网格：按月生成周视图",
        "使用 calendar.monthcalendar 生成月份的周网格，并按星期标题对齐输出。",
        ["calendar", "date", "strings"],
        """
        import calendar

        year, month = 2026, 11
        calendar.setfirstweekday(calendar.MONDAY)
        weeks = calendar.monthcalendar(year, month)

        print(f"{year} 年 {month} 月 · {calendar.month_name[month]}")
        print("Mo Tu We Th Fr Sa Su")
        for week in weeks:
            cells = [f"{day:2d}" if day else "  " for day in week]
            print(" ".join(cells))

        print("本月天数:", calendar.monthrange(year, month)[1])
        print("是否闰年:", calendar.isleap(year))
        """,
    ),
    _ex(
        "lib-simple-056-hash-checksum",
        "哈希校验：CRC32 与 SHA-256",
        "对同一段文本计算 CRC32 和 SHA-256，并用摘要识别重复内容。",
        ["hashlib", "zlib", "security"],
        """
        import hashlib
        import zlib

        messages = [
            "Python 在浏览器里运行",
            "Python 在浏览器里运行",
            "另一段完全不同的文本",
        ]
        seen = {}

        for message in messages:
            data = message.encode("utf-8")
            crc = zlib.crc32(data) & 0xFFFFFFFF
            digest = hashlib.sha256(data).hexdigest()
            status = "重复内容" if digest in seen else "首次出现"
            seen[digest] = message
            print(f"{message!r}")
            print(f"  CRC32 : {crc:08x}")
            print(f"  SHA256: {digest[:24]}…")
            print(f"  状态  : {status}")

        print("唯一内容数量:", len(seen))
        """,
    ),
    _ex(
        "lib-simple-057-uuid-short-id",
        "UUID 与短 ID：随机标识符",
        "生成随机 UUID 和基于名称的确定性 UUID，并把 128 位值压缩成短 ID。",
        ["uuid", "secrets", "ids"],
        """
        import base64
        import uuid

        random_id = uuid.uuid4()
        print("随机 UUID:", random_id)

        namespace = uuid.NAMESPACE_DNS
        first = uuid.uuid5(namespace, "zzurvanaes.info")
        second = uuid.uuid5(namespace, "zzurvanaes.info")
        print("确定性 UUID:", first)
        print("相同名称结果一致:", first == second)

        def short_id(value):
            raw = base64.urlsafe_b64encode(value.bytes).decode("ascii")
            return raw.rstrip("=")[:12]

        print("随机短 ID:", short_id(random_id))
        print("确定性短 ID:", short_id(first))
        print("UUID 位数:", len(str(first).replace("-", "")) * 4)
        """,
    ),
    _ex(
        "lib-simple-058-struct-color",
        "struct：打包与解包颜色",
        "使用 struct 在整数、字节串和 RGBA 通道之间转换，理解紧凑二进制布局。",
        ["struct", "binary", "colors"],
        """
        import struct

        def pack_rgba(red, green, blue, alpha=255):
            return struct.pack("4B", red, green, blue, alpha)

        def unpack_rgba(data):
            return struct.unpack("4B", data)

        raw = pack_rgba(30, 144, 255, 200)
        print("RGBA 字节:", list(raw))
        print("解包结果:", unpack_rgba(raw))
        print("字节长度:", struct.calcsize("4B"))

        packed = struct.pack(">I", 0x1E90FF)
        print("32 位整数:", list(packed))
        red, green, blue = struct.unpack("3B", packed[1:])
        print("拆出 RGB:", (red, green, blue))
        print("HEX:", f"#{red:02X}{green:02X}{blue:02X}")
        """,
    ),
    _ex(
        "lib-simple-059-chainmap-config",
        "ChainMap：多层配置覆盖",
        "把默认配置、环境配置和用户配置串成查找链，展示优先级与写回行为。",
        ["collections", "config", "dicts"],
        """
        from collections import ChainMap

        defaults = {"theme": "dark", "font_size": 14, "timeout": 10}
        environment = {"theme": "light", "timeout": 20}
        user = {"font_size": 18}

        config = ChainMap(user, environment, defaults)
        for key in ("theme", "font_size", "timeout"):
            print(f"{key:<10} = {config[key]}")

        print("实际生效配置:", dict(config))
        print("timeout 来自:", next(
            name for name, layer in zip(("user", "env", "default"), config.maps)
            if key in layer
        ))

        config["timeout"] = 30
        print("修改后 timeout:", config["timeout"])
        print("默认层是否被修改:", defaults["timeout"])
        """,
    ),
    _ex(
        "lib-simple-060-typeddict-profile",
        "TypedDict：为字典声明字段类型",
        "用 TypedDict 描述用户资料结构，并让函数签名表达需要的字段。",
        ["typing", "functions", "dicts"],
        """
        from typing import TypedDict

        class Profile(TypedDict):
            name: str
            age: int
            skills: list[str]

        def summarize(profile: Profile) -> str:
            skills = "、".join(profile["skills"])
            return f"{profile['name']}（{profile['age']} 岁）：{skills}"

        people: list[Profile] = [
            {"name": "Ada", "age": 36, "skills": ["Python", "数学"]},
            {"name": "Linus", "age": 54, "skills": ["C", "内核"]},
        ]

        for person in people:
            print(summarize(person))

        first = people[0]
        first["skills"] = first["skills"] + ["静态类型"]
        print("更新后:", first["skills"])
        print("字段列表:", list(Profile.__annotations__))
        """,
    ),
    _ex(
        "lib-simple-061-class-inheritance",
        "类继承：员工与经理",
        "通过继承复用员工字段，使用 super() 扩展描述，并重写实例方法。",
        ["classes", "inheritance", "oop"],
        """
        class Employee:
            def __init__(self, name, department):
                self.name = name
                self.department = department

            def describe(self):
                return f"{self.name} 在 {self.department} 工作"

        class Manager(Employee):
            def __init__(self, name, department, reports):
                super().__init__(name, department)
                self.reports = reports

            def describe(self):
                base = super().describe()
                return f"{base}，管理 {len(self.reports)} 位成员"

        team = [
            Employee("林小舟", "平台组"),
            Manager("陈可", "平台组", ["林小舟", "周远"]),
            Manager("周远", "数据组", ["Ada"]),
        ]

        for member in team:
            print(type(member).__name__, "→", member.describe())

        manager = team[1]
        print("是否员工实例:", isinstance(manager, Employee))
        """,
    ),
    _ex(
        "lib-simple-062-unicode-normalization",
        "Unicode 归一化：全角、组合字符与大小写",
        "使用 unicodedata.normalize 和 casefold 处理全角字符、组合重音与德语 ß。",
        ["unicode", "strings", "text"],
        """
        import unicodedata

        samples = [
            "Ｃｏｄｅ ①",
            "cafe\\u0301",
            "Straße",
            "ＡＢＣ　１２３",
        ]

        for raw in samples:
            normalized = unicodedata.normalize("NFKC", raw)
            folded = normalized.casefold()
            print(f"原始  : {raw!r}")
            print(f"NFKC  : {normalized!r}")
            print(f"casefold: {folded!r}")
            print(f"长度  : {len(raw)} -> {len(normalized)}")
            print()

        left = unicodedata.normalize("NFC", "cafe\\u0301")
        right = unicodedata.normalize("NFC", "café")
        print("组合重音相等:", left == right, left)
        """,
    ),
    _ex(
        "lib-simple-063-text-table",
        "文本表格：中英文对齐输出",
        "按显示宽度计算列宽，处理中日韩宽字符和组合字符，生成对齐的文本表格。",
        ["strings", "formatting", "tables"],
        """
        import unicodedata

        def display_width(text):
            width = 0
            for character in text:
                if unicodedata.combining(character):
                    continue
                width += 2 if unicodedata.east_asian_width(character) in "WF" else 1
            return width

        def pad(text, width):
            return text + " " * (width - display_width(text))

        def render(headers, rows):
            widths = [
                max(display_width(str(row[index])) for row in (headers, *rows))
                for index in range(len(headers))
            ]
            lines = []
            for row in (headers, *rows):
                cells = [
                    pad(str(value), widths[index])
                    for index, value in enumerate(row)
                ]
                lines.append(" | ".join(cells).rstrip())
            return "\\n".join(lines)

        table = render(
            ("商品", "数量", "单价"),
            [("机械键盘", 1, 399.0), ("USB-C 线", 3, 39.0), ("显示器支架", 2, 159.0)],
        )
        print(table)
        print("列宽检查:", display_width("机械键盘"), display_width("USB-C"))
        """,
    ),
    _ex(
        "lib-simple-064-translate-leet",
        "str.translate：字符映射与删除",
        "用 maketrans 建立字符替换表，把文本转换成 Leet 风格并尝试删除元音。",
        ["strings", "unicode", "translate"],
        """
        message = "The quick brown fox jumps over the lazy dog"
        leet_table = str.maketrans({
            "a": "4", "e": "3", "i": "1", "o": "0", "s": "5", "t": "7",
        })
        print("原文:", message)
        print("Leet :", message.translate(leet_table))

        vowel_table = str.maketrans("", "", "aeiouAEIOU")
        print("去元音:", message.translate(vowel_table))

        custom = str.maketrans("python", "PYTHON")
        print("映射大小写:", "python is readable".translate(custom))
        print("映射结果长度:", len(message.translate(leet_table)))
        """,
    ),
    _ex(
        "lib-simple-065-math-trig",
        "三角函数表：角度、弧度和斜边",
        "用 math 计算常见角度的正弦余弦，演示 radians、hypot 与 isclose。",
        ["math", "geometry", "functions"],
        """
        import math

        print("角度   sin      cos      tan")
        for angle in range(0, 91, 15):
            radians = math.radians(angle)
            tangent = math.tan(radians)
            if angle in (0, 90):
                tangent_text = "  0.000" if angle == 0 else " 未定义"
            else:
                tangent_text = f"{tangent:7.3f}"
            print(
                f"{angle:>3}°  {math.sin(radians):7.4f}  "
                f"{math.cos(radians):7.4f}  {tangent_text}"
            )

        print("3-4-5 斜边:", math.hypot(3, 4))
        print("sin(30°) 约等于 0.5:", math.isclose(
            math.sin(math.radians(30)), 0.5, rel_tol=1e-12, abs_tol=1e-12
        ))
        print("π 的近似值:", round(math.pi, 6))
        """,
    ),
    _ex(
        "lib-simple-066-regex-named-groups",
        "正则命名分组：提取与重排日期",
        "使用命名分组解析日志中的 ISO 日期，并借助 \\g<name> 重排输出格式。",
        ["regex", "date", "strings"],
        """
        import re

        date_pattern = re.compile(
            r"(?P<year>\\d{4})-(?P<month>\\d{2})-(?P<day>\\d{2})"
        )

        lines = [
            "部署完成于 2026-11-23，版本 1.4.0",
            "下一次发布：2027-01-05",
            "没有日期的普通日志",
        ]

        for line in lines:
            match = date_pattern.search(line)
            if match is None:
                print("未找到日期:", line)
                continue
            print(
                f"{match.group('year')} 年 {match.group('month')} 月 "
                f"{match.group('day')} 日 | 跨度 {match.span()}"
            )

        replaced = date_pattern.sub(
            r"\\g<day>/\\g<month>/\\g<year>", "截止日期：2026-11-30"
        )
        print("重排后:", replaced)
        print("分组名:", date_pattern.groupindex)
        """,
    ),
    _ex(
        "lib-simple-067-iso-calendar",
        "ISO 日历：周数与工作日",
        "使用 date.fromisoformat、isocalendar 和 timedelta 计算连续几天的周信息。",
        ["datetime", "calendar", "formatting"],
        """
        from datetime import date, timedelta

        start = date.fromisoformat("2026-11-23")
        print("起始日期:", start)
        print("星期名称:", start.strftime("%A"))

        for offset in range(5):
            day = start + timedelta(days=offset)
            iso = day.isocalendar()
            print(
                f"{day.isoformat()} | ISO 年 {iso.year} 第 {iso.week:02d} 周 "
                f"| 星期 {iso.weekday} | {day.strftime('%Y/%m/%d')}"
            )

        end = date(2026, 12, 31)
        print("距离年底:", (end - start).days, "天")
        print("周末?", start.weekday() >= 5)
        """,
    ),
    _ex(
        "lib-simple-068-weighted-choice",
        "加权随机：按权重抽取结果",
        "实现累积权重抽样，用固定随机种子复现实验，并用 Counter 统计分布。",
        ["random", "statistics", "algorithms"],
        """
        import random
        from collections import Counter

        rng = random.Random(2026)
        options = [("Python", 5), ("Rust", 3), ("Go", 2)]

        def weighted_choice(items):
            total = sum(weight for _, weight in items)
            point = rng.uniform(0, total)
            cumulative = 0
            for value, weight in items:
                cumulative += weight
                if point <= cumulative:
                    return value
            return items[-1][0]

        samples = [weighted_choice(options) for _ in range(200)]
        counts = Counter(samples)
        for name, weight in options:
            expected = weight / sum(value for _, value in options)
            print(
                f"{name:<6} 权重 {weight} | 期望 {expected:.1%} "
                f"| 实际 {counts[name] / len(samples):.1%}"
            )
        print("样本数:", len(samples))
        print("分布:", dict(counts))
        """,
    ),
    _ex(
        "lib-simple-069-nested-lookup",
        "嵌套配置查找：点路径与默认值",
        "实现 get_path 安全读取多层字典，缺省键不会抛出异常，并支持批量查询。",
        ["dicts", "functions", "config"],
        """
        config = {
            "server": {"host": "127.0.0.1", "port": 8080,
                       "database": {"name": "app", "pool": 5}},
            "features": {"dark_mode": True},
        }

        def get_path(data, path, default=None):
            current = data
            for part in path.split("."):
                if not isinstance(current, dict) or part not in current:
                    return default
                current = current[part]
            return current

        queries = [
            "server.host",
            "server.database.name",
            "server.database.timeout",
            "features.dark_mode",
        ]
        for path in queries:
            print(f"{path:<24} -> {get_path(config, path, '未配置')!r}")

        print("对象类型:", type(get_path(config, "server")).__name__)
        print("批量结果:", [get_path(config, path, "-") for path in queries])
        """,
    ),
    _ex(
        "lib-simple-070-logging-levels",
        "logging：分级别记录到内存",
        "配置日志级别和格式化器，把 INFO、WARNING、ERROR 写入 StringIO 后读取。",
        ["logging", "io", "debugging"],
        """
        import io
        import logging

        buffer = io.StringIO()
        logger = logging.getLogger("library.logging")
        logger.handlers.clear()
        logger.setLevel(logging.DEBUG)
        logger.propagate = False

        handler = logging.StreamHandler(buffer)
        handler.setFormatter(
            logging.Formatter("%(levelname)-8s %(message)s")
        )
        logger.addHandler(handler)

        logger.debug("正在加载配置")
        logger.info("服务启动于 8080 端口")
        logger.warning("缓存命中率低于 40%")
        logger.error("数据库连接超时")

        print(buffer.getvalue().strip())
        print("记录总行数:", len(buffer.getvalue().strip().splitlines()))
        print("当前级别:", logging.getLevelName(logger.level))
        """,
    ),
)
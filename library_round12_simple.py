"""One hundred additional beginner examples for the round-12 library.

Each family renders a small self-contained program for five themed datasets.
The generated snippets only use the standard library and print their results,
so they can be executed in the browser kernel.
"""

from __future__ import annotations

from library_round12_common import build_examples, render


def _stats(variant):
    return render(
        """
        from statistics import mean, median, pstdev

        values = __DATA__
        total = sum(values)
        print("样本:", values)
        print(f"个数={len(values)} 总和={total} 平均={mean(values):.2f}")
        print(f"中位数={median(values)} 极差={max(values) - min(values)}")
        print(f"标准差={pstdev(values):.2f} 最大={max(values)} 最小={min(values)}")
        """,
        data=repr(variant["values"]),
    )


def _word_frequency(variant):
    return render(
        """
        from collections import Counter

        text = __TEXT__
        stop = {"the", "a", "and", "to", "of", "in", "is", "it", "for", "with"}
        words = [word.strip(".,!?;:").lower() for word in text.split()]
        filtered = [word for word in words if word and word not in stop]
        counts = Counter(filtered)
        print("总词数:", len(words))
        print("不同词数:", len(counts))
        for rank, (word, count) in enumerate(counts.most_common(5), 1):
            print(f"{rank}. {word:<12} {count:>2} 次")
        """,
        text=repr(variant["text"]),
    )


def _unit_table(variant):
    return render(
        """
        values = __VALUES__
        factor = __FACTOR__
        print(f"{'__SOURCE__':>8} {'__TARGET__':>10}")
        print("-" * 24)
        for value in values:
            print(f"{value:>8.2f} {value * factor:>10.2f}")
        print("已换算", len(values), "条记录")
        """,
        values=repr(variant["values"]),
        factor=repr(variant["factor"]),
        source=variant["source"],
        target=variant["target"],
    )


def _string_inspect(variant):
    return render(
        """
        import re

        text = __TEXT__
        lowered = text.lower()
        vowels = sum(1 for char in lowered if char in "aeiou")
        digits = sum(1 for char in text if char.isdigit())
        letters = sum(1 for char in text if char.isalpha())
        clean = re.sub(r"[^a-z0-9\\u4e00-\\u9fff]", "", lowered)
        print("原文:", text)
        print("长度:", len(text), "字母:", letters, "数字:", digits, "元音:", vowels)
        print("反转:", text[::-1])
        print("是否回文:", clean == clean[::-1])
        print("大写:", text.upper())
        """,
        text=repr(variant["text"]),
    )


def _inventory(variant):
    return render(
        """
        inventory = __DATA__
        safe_stock = __SAFE__
        total_value = 0.0
        for name, (quantity, price) in inventory.items():
            value = quantity * price
            total_value += value
            flag = "补充" if quantity < safe_stock else "正常"
            print(f"{name:<8} 数量={quantity:>3} 单价={price:>6.1f} 金额={value:>8.1f} {flag}")
        print(f"库存总金额: {total_value:.2f}")
        low = [name for name, (quantity, _) in inventory.items() if quantity < safe_stock]
        print("低于安全库存:", "、".join(low) if low else "无")
        """,
        data=repr(variant["stock"]),
        safe=repr(variant["safe"]),
    )


def _records(variant):
    return render(
        """
        records = __DATA__
        ranked = sorted(records, key=lambda item: (-item[1], item[0]))
        print("按分数降序排列：")
        for position, (name, score) in enumerate(ranked, 1):
            print(f"{position:>2}. {name:<10} {score:>5.1f}")
        top_three = sum(score for _, score in ranked[:3]) / 3
        print(f"前三名平均分: {top_three:.2f}")
        print("最低分:", ranked[-1][0], ranked[-1][1])
        """,
        data=repr(variant["records"]),
    )


def _number_theory(variant):
    return render(
        """
        from math import gcd, lcm

        pairs = __PAIRS__
        limit = __LIMIT__
        for left, right in pairs:
            print(f"gcd({left}, {right}) = {gcd(left, right)}")
            print(f"lcm({left}, {right}) = {lcm(left, right)}")

        def is_prime(number):
            if number < 2:
                return False
            for divisor in range(2, int(number ** 0.5) + 1):
                if number % divisor == 0:
                    return False
            return True

        primes = [value for value in range(2, limit + 1) if is_prime(value)]
        print(f"{limit} 以内的素数:", primes)
        """,
        pairs=repr(variant["pairs"]),
        limit=repr(variant["limit"]),
    )


def _sequences(variant):
    return render(
        """
        from functools import lru_cache

        @lru_cache(maxsize=None)
        def fib(number):
            return number if number < 2 else fib(number - 1) + fib(number - 2)

        length = __LENGTH__
        start = __START__
        print("斐波那契前", length, "项:", [fib(index) for index in range(length)])

        value = start
        steps = 0
        path = [value]
        while value != 1:
            value = value // 2 if value % 2 == 0 else 3 * value + 1
            path.append(value)
            steps += 1
        print("考拉兹起点:", start, "步数:", steps)
        print("路径前 12 项:", path[:12])
        """,
        length=repr(variant["length"]),
        start=repr(variant["start"]),
    )


def _cipher(variant):
    return render(
        """
        def encode(text, shift):
            result = []
            for character in text:
                if "a" <= character <= "z":
                    result.append(chr((ord(character) - 97 + shift) % 26 + 97))
                elif "A" <= character <= "Z":
                    result.append(chr((ord(character) - 65 + shift) % 26 + 65))
                else:
                    result.append(character)
            return "".join(result)

        def decode(text, shift):
            return encode(text, -shift)

        message = __TEXT__
        shift = __SHIFT__
        encrypted = encode(message, shift)
        print("明文:", message)
        print("密文:", encrypted)
        print("还原:", decode(encrypted, shift))
        assert decode(encrypted, shift) == message
        """,
        text=repr(variant["text"]),
        shift=repr(variant["shift"]),
    )


def _dates(variant):
    return render(
        """
        from datetime import date

        reference = date(2026, 11, 25)
        events = __DATA__
        for label, iso_text in events:
            day = date.fromisoformat(iso_text)
            weekday = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"][day.weekday()]
            delta = (day - reference).days
            print(f"{label:<10} {iso_text} {weekday} 年内第 {day.timetuple().tm_yday} 天")
            print(f"距离参考日 {delta:+d} 天")
        """,
        data=repr(variant["events"]),
    )


def _decimal_split(variant):
    return render(
        """
        from decimal import Decimal, ROUND_HALF_UP

        total = Decimal("__TOTAL__")
        people = __PEOPLE__
        tip_rate = Decimal("__TIP__")
        tip = (total * tip_rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        grand = total + tip
        share = (grand / people).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        print("账单:", total, "服务费:", tip, "合计:", grand)
        print("人数:", people)
        print("每人应付:", share)
        print("按人数收回:", share * people)
        """,
        total=variant["total"],
        people=repr(variant["people"]),
        tip=variant["tip"],
    )


def _menu(variant):
    return render(
        """
        menu = __MENU__
        choices = __CHOICES__
        print("今日菜单")
        for index, (name, price) in enumerate(menu, 1):
            print(f"{index}. {name:<10} ¥{price:.1f}")
        total = 0.0
        print("点单：")
        for index in choices:
            name, price = menu[index - 1]
            total += price
            print(f"  #{index} {name} ¥{price:.1f}")
        print(f"合计: ¥{total:.2f}")
        """,
        menu=repr(variant["menu"]),
        choices=repr(variant["choices"]),
    )


def _matrix(variant):
    return render(
        """
        matrix = __DATA__
        row_sums = [sum(row) for row in matrix]
        column_sums = [sum(column) for column in zip(*matrix)]
        transposed = [list(row) for row in zip(*matrix)]
        print("矩阵:")
        for row in matrix:
            print(" ", row)
        print("行和:", row_sums)
        print("列和:", column_sums)
        print("转置:")
        for row in transposed:
            print(" ", row)
        print("总和:", sum(row_sums))
        """,
        data=repr(variant["matrix"]),
    )


def _sets(variant):
    return render(
        """
        left = __LEFT__
        right = __RIGHT__
        left_set = set(left)
        right_set = set(right)
        print("集合 A:", sorted(left_set))
        print("集合 B:", sorted(right_set))
        print("交集:", sorted(left_set & right_set))
        print("仅 A 有:", sorted(left_set - right_set))
        print("仅 B 有:", sorted(right_set - left_set))
        print("对称差:", sorted(left_set ^ right_set))
        print("并集数量:", len(left_set | right_set))
        """,
        left=repr(variant["left"]),
        right=repr(variant["right"]),
    )


def _zip_report(variant):
    return render(
        """
        names = __NAMES__
        scores = __SCORES__
        pass_line = __PASS__
        paired = dict(zip(names, scores))
        print("配对字典:", paired)
        passed = [name for name, score in zip(names, scores) if score >= pass_line]
        print("及格名单:", "、".join(passed) if passed else "无")
        average = sum(scores) / len(scores)
        print(f"平均分: {average:.2f} 最高分: {max(scores)}")
        for name, score in sorted(zip(names, scores), key=lambda item: -item[1]):
            print(f"{name:<8} {score:>4}")
        """,
        names=repr(variant["names"]),
        scores=repr(variant["scores"]),
        **{"pass": repr(variant["pass_line"])},
    )


def _comprehension(variant):
    return render(
        """
        numbers = __DATA__
        threshold = __THRESHOLD__
        squares = [value * value for value in numbers if value % 2 == 0 and value > threshold]
        long_way = []
        for value in numbers:
            if value % 2 == 0 and value > threshold:
                long_way.append(value * value)
        print("原始数据:", numbers)
        print("阈值:", threshold)
        print("推导式结果:", squares)
        print("循环结果一致:", squares == long_way)
        print("结果个数:", len(squares), "总和:", sum(squares))
        """,
        data=repr(variant["values"]),
        threshold=repr(variant["threshold"]),
    )


def _formatting(variant):
    return render(
        """
        products = __DATA__
        print(f"{'商品':<10}{'单价':>8}{'数量':>6}{'小计':>10}")
        print("-" * 34)
        total = 0
        for name, price, quantity in products:
            subtotal = price * quantity
            total += subtotal
            print(f"{name:<10}{price:>8.1f}{quantity:>6}{subtotal:>10,.2f}")
        print("-" * 34)
        print(f"{'合计':<10}{'':>8}{'':>6}{total:>10,.2f}")
        """,
        data=repr(variant["products"]),
    )


def _geometry(variant):
    return render(
        """
        import math

        circle_radius = __RADIUS__
        width = __WIDTH__
        height = __HEIGHT__
        triangle = __TRIANGLE__
        circle_area = math.pi * circle_radius ** 2
        circle_perimeter = 2 * math.pi * circle_radius
        rectangle_area = width * height
        semi_perimeter = sum(triangle) / 2
        triangle_area = math.sqrt(
            semi_perimeter
            * (semi_perimeter - triangle[0])
            * (semi_perimeter - triangle[1])
            * (semi_perimeter - triangle[2])
        )
        print(f"圆: 半径={circle_radius} 面积={circle_area:.2f} 周长={circle_perimeter:.2f}")
        print(f"矩形: {width}×{height} 面积={rectangle_area} 周长={2 * (width + height)}")
        print(f"三角形: 边长={triangle} 面积={triangle_area:.2f}")
        """,
        radius=repr(variant["radius"]),
        width=repr(variant["width"]),
        height=repr(variant["height"]),
        triangle=repr(variant["triangle"]),
    )


def _text_stats(variant):
    return render(
        """
        text = __TEXT__
        sentences = [
            part.strip()
            for part in text.replace("!", ".").replace("?", ".").split(".")
            if part.strip()
        ]
        words = text.split()
        letters = sum(len(word.strip(".,!?")) for word in words)
        acronym = "".join(word[0].upper() for word in words if word[:1].isalpha())
        print("句子数:", len(sentences))
        print("词数:", len(words))
        print(f"平均词长: {letters / len(words):.2f}")
        print("首字母缩写:", acronym[:12])
        print("首句:", sentences[0] if sentences else "")
        """,
        text=repr(variant["text"]),
    )


def _validation(variant):
    return render(
        """
        import re

        candidates = __DATA__
        pattern = re.compile(r"^[a-z][a-z0-9_]{2,15}$")
        valid = []
        errors = []
        for name in candidates:
            if pattern.fullmatch(name):
                valid.append(name)
            else:
                errors.append((name, "需以小写字母开头，3–16 位字母数字或下划线"))
        print("待校验:", candidates)
        print("合法用户名:", valid)
        for name, reason in errors:
            print(f"拒绝 {name!r}: {reason}")
        print("通过率:", f"{len(valid) / len(candidates):.0%}")
        """,
        data=repr(variant["candidates"]),
    )


SIMPLE_FAMILIES = [
    {
        "slug": "seq-stats",
        "title": "序列统计：{topic}",
        "desc": "对{topic}的数据计算总和、平均值、中位数、极差与总体标准差，练习 statistics 模块。",
        "tags": ["numbers", "statistics"],
        "build": _stats,
        "variants": [
            {"slug": "sales", "topic": "月度销售额", "values": [1280, 960, 1540, 870, 1320]},
            {"slug": "scores", "topic": "班级成绩", "values": [88, 92, 79, 95, 85, 90]},
            {"slug": "weather", "topic": "一周气温", "values": [21, 24, 19, 26, 23, 22, 25]},
            {"slug": "mileage", "topic": "跑步里程", "values": [5.2, 6.8, 7.5, 4.9, 8.1]},
            {"slug": "stock", "topic": "库存件数", "values": [42, 38, 51, 47, 39, 44]},
        ],
    },
    {
        "slug": "word-frequency",
        "title": "词频统计：{topic}",
        "desc": "用 Counter 统计{topic}中的高频词，过滤常见停用词并输出前五名。",
        "tags": ["strings", "collections"],
        "build": _word_frequency,
        "variants": [
            {"slug": "automation", "topic": "自动化脚本", "text": "python makes automation simple and python keeps tests fast and readable"},
            {"slug": "library", "topic": "代码库介绍", "text": "the library is small but the library is complete and the code is clear"},
            {"slug": "pipeline", "topic": "数据管道", "text": "data flows through the pipeline while the pipeline keeps the data clean"},
            {"slug": "editor", "topic": "编辑器说明", "text": "the editor runs in the browser and the browser keeps the session alive"},
            {"slug": "habits", "topic": "习惯养成", "text": "small steps build strong habits and strong habits build good code"},
        ],
    },
    {
        "slug": "unit-table",
        "title": "单位换算表：{topic}",
        "desc": "批量把{topic}的数据换算为对照单位，使用格式化字符串输出整齐的三列表格。",
        "tags": ["numbers", "formatting"],
        "build": _unit_table,
        "variants": [
            {"slug": "km-mi", "topic": "公里转英里", "values": [1, 5, 10, 21.1, 42.195], "factor": 0.621371, "source": "公里", "target": "英里"},
            {"slug": "kg-lb", "topic": "千克转磅", "values": [1, 2.5, 5, 10, 25], "factor": 2.20462, "source": "千克", "target": "磅"},
            {"slug": "l-gal", "topic": "升转加仑", "values": [1, 4, 8, 12, 20], "factor": 0.264172, "source": "升", "target": "加仑"},
            {"slug": "m-ft", "topic": "米转英尺", "values": [1.5, 3, 10, 50, 100], "factor": 3.28084, "source": "米", "target": "英尺"},
            {"slug": "ha-acre", "topic": "公顷转英亩", "values": [0.5, 1, 2, 5, 10], "factor": 2.47105, "source": "公顷", "target": "英亩"},
        ],
    },
    {
        "slug": "string-inspect",
        "title": "字符串体检：{topic}",
        "desc": "统计{topic}的长度、字母、数字与元音数量，并检查反转和回文性质。",
        "tags": ["strings", "regex"],
        "build": _string_inspect,
        "variants": [
            {"slug": "palindrome", "topic": "回文短语", "text": "Was it a car or a cat I saw"},
            {"slug": "slogan", "topic": "学习口号", "text": "Level up your Python skills"},
            {"slug": "mixed", "topic": "中英混排", "text": "你好世界你好"},
            {"slug": "pets", "topic": "宠物标语", "text": "Step on no pets"},
            {"slug": "version", "topic": "版本说明", "text": "Python 3.12 makes strings fun 2026"},
        ],
    },
    {
        "slug": "inventory",
        "title": "库存盘点：{topic}",
        "desc": "遍历{topic}的库存字典，汇总库存金额并标记低于安全库存的商品。",
        "tags": ["dicts", "loops"],
        "build": _inventory,
        "variants": [
            {"slug": "devices", "topic": "电脑外设", "stock": {"键盘": (12, 199.0), "鼠标": (30, 89.0), "显示器": (5, 1299.0), "耳机": (8, 399.0)}, "safe": 10},
            {"slug": "fruit", "topic": "水果库存", "stock": {"苹果": (50, 3.5), "香蕉": (8, 2.8), "橙子": (24, 4.2), "葡萄": (6, 12.0)}, "safe": 10},
            {"slug": "hardware", "topic": "五金零件", "stock": {"螺栓": (500, 0.2), "螺母": (420, 0.15), "垫片": (90, 0.08)}, "safe": 100},
            {"slug": "office", "topic": "办公耗材", "stock": {"A4纸": (18, 25.0), "墨盒": (4, 180.0), "文件夹": (22, 8.5)}, "safe": 5},
            {"slug": "coffee", "topic": "咖啡吧台", "stock": {"咖啡豆": (7, 68.0), "牛奶": (12, 12.5), "糖浆": (3, 45.0)}, "safe": 8},
        ],
    },
    {
        "slug": "sort-records",
        "title": "成绩排序：{topic}",
        "desc": "对{topic}的记录按分数降序排序，输出前三名平均分和最低分。",
        "tags": ["sorting", "lists"],
        "build": _records,
        "variants": [
            {"slug": "final", "topic": "期末成绩", "records": [("林夏", 92.5), ("周远", 88.0), ("陈一", 95.5), ("苏禾", 91.0), ("赵川", 84.5)]},
            {"slug": "english", "topic": "英语竞赛", "records": [("Alice", 88), ("Bob", 92), ("Cara", 79), ("Dan", 95), ("Eve", 85)]},
            {"slug": "math", "topic": "数学测验", "records": [("一班", 86.5), ("二班", 90.0), ("三班", 78.5), ("四班", 93.0)]},
            {"slug": "coding", "topic": "编程考核", "records": [("阿杰", 80), ("小敏", 97), ("老王", 72), ("小周", 89)]},
            {"slug": "theory", "topic": "体育理论", "records": [("红队", 75), ("蓝队", 81), ("绿队", 68), ("黄队", 84)]},
        ],
    },
    {
        "slug": "number-theory",
        "title": "数论小工具：{topic}",
        "desc": "计算{topic}中的最大公约数、最小公倍数，判断素数并列出小素数。",
        "tags": ["numbers", "math"],
        "build": _number_theory,
        "variants": [
            {"slug": "pairs-a", "topic": "公约数与公倍数", "pairs": [(12, 18), (35, 49), (100, 75)], "limit": 50},
            {"slug": "pairs-b", "topic": "互质组合", "pairs": [(7, 13), (21, 6), (48, 36)], "limit": 40},
            {"slug": "pairs-c", "topic": "大数拆解", "pairs": [(81, 27), (14, 35), (60, 90)], "limit": 60},
            {"slug": "pairs-d", "topic": "日常分组", "pairs": [(17, 19), (52, 39), (24, 64)], "limit": 45},
            {"slug": "pairs-e", "topic": "筛选素数", "pairs": [(99, 121), (45, 60), (8, 12)], "limit": 30},
        ],
    },
    {
        "slug": "sequences",
        "title": "递推序列：{topic}",
        "desc": "用记忆化生成{topic}的斐波那契片段，并统计考拉兹猜想的步数。",
        "tags": ["sequences", "functions"],
        "build": _sequences,
        "variants": [
            {"slug": "start-27", "topic": "中段起点", "length": 12, "start": 27},
            {"slug": "start-97", "topic": "长序列观察", "length": 15, "start": 97},
            {"slug": "start-6", "topic": "小数字起步", "length": 10, "start": 6},
            {"slug": "start-42", "topic": "偶起点测试", "length": 18, "start": 42},
            {"slug": "start-70", "topic": "递推对照", "length": 14, "start": 70},
        ],
    },
    {
        "slug": "shift-cipher",
        "title": "位移加密：{topic}",
        "desc": "用循环移位对{topic}的文本加密并解密，演示字符编码与取模运算。",
        "tags": ["strings", "cipher"],
        "build": _cipher,
        "variants": [
            {"slug": "library", "topic": "图书馆留言", "text": "Meet me at the library", "shift": 3},
            {"slug": "browser", "topic": "浏览器运行", "text": "Python runs in the browser", "shift": 5},
            {"slug": "fox", "topic": "字母练习", "text": "The quick brown fox", "shift": 7},
            {"slug": "daily", "topic": "每日代码", "text": "Code every single day", "shift": 11},
            {"slug": "simple", "topic": "极简格言", "text": "Keep it simple", "shift": 13},
        ],
    },
    {
        "slug": "date-weekday",
        "title": "日期计算：{topic}",
        "desc": "解析{topic}的日期，输出星期、年内天数和距离参考日的天数。",
        "tags": ["datetime", "formatting"],
        "build": _dates,
        "variants": [
            {"slug": "milestones", "topic": "里程碑日期", "events": [("项目启动", "2026-01-05"), ("首次发布", "2026-03-18"), ("版本冻结", "2026-06-30")]},
            {"slug": "contest", "topic": "活动日程", "events": [("报名开始", "2026-02-10"), ("报名截止", "2026-02-28"), ("比赛日", "2026-03-15")]},
            {"slug": "holidays", "topic": "节假日", "events": [("春节", "2026-02-17"), ("劳动节", "2026-05-01"), ("国庆节", "2026-10-01")]},
            {"slug": "personal", "topic": "个人纪念日", "events": [("生日", "2026-04-09"), ("纪念日", "2026-08-22"), ("年度总结", "2026-12-20")]},
            {"slug": "school", "topic": "学期节点", "events": [("开学", "2026-09-01"), ("期中", "2026-11-09"), ("期末", "2027-01-18")]},
        ],
    },
    {
        "slug": "decimal-split",
        "title": "账单分摊：{topic}",
        "desc": "使用 Decimal 为{topic}加上服务费后平均分摊，示范金额的精确舍入。",
        "tags": ["decimal", "numbers"],
        "build": _decimal_split,
        "variants": [
            {"slug": "dinner3", "topic": "三人聚餐", "total": "268.40", "people": 3, "tip": "0.10"},
            {"slug": "tea4", "topic": "四人下午茶", "total": "96.75", "people": 4, "tip": "0.15"},
            {"slug": "team6", "topic": "团队聚餐", "total": "512.00", "people": 6, "tip": "0.08"},
            {"slug": "couple2", "topic": "双人晚餐", "total": "45.90", "people": 2, "tip": "0.20"},
            {"slug": "annual8", "topic": "年会账单", "total": "1288.88", "people": 8, "tip": "0.12"},
        ],
    },
    {
        "slug": "enumerate-menu",
        "title": "菜单编号：{topic}",
        "desc": "用 enumerate 为{topic}生成带序号的菜单，并按点单索引计算总额。",
        "tags": ["enumeration", "lists"],
        "build": _menu,
        "variants": [
            {"slug": "family", "topic": "家庭晚餐", "menu": [("番茄牛腩", 38.0), ("清蒸鲈鱼", 58.0), ("蒜蓉西兰花", 22.0), ("米饭", 3.0)], "choices": [1, 3, 4]},
            {"slug": "coffee", "topic": "咖啡小憩", "menu": [("拿铁", 28.0), ("美式", 22.0), ("可颂", 18.0), ("芝士蛋糕", 32.0)], "choices": [1, 2, 3]},
            {"slug": "breakfast", "topic": "早餐点单", "menu": [("牛肉面", 26.0), ("小菜", 8.0), ("豆浆", 6.0)], "choices": [1, 1, 2, 3]},
            {"slug": "japanese", "topic": "日式套餐", "menu": [("寿司拼盘", 88.0), ("味噌汤", 12.0), ("抹茶冰淇淋", 20.0)], "choices": [1, 2, 3]},
            {"slug": "fastfood", "topic": "快餐组合", "menu": [("汉堡", 32.0), ("薯条", 15.0), ("可乐", 9.0), ("沙拉", 18.0)], "choices": [1, 2, 3, 4]},
        ],
    },
    {
        "slug": "matrix-basics",
        "title": "矩阵基础：{topic}",
        "desc": "对{topic}的二维列表求行和、列和与转置，理解嵌套推导式与 zip(*matrix)。",
        "tags": ["matrices", "lists"],
        "build": _matrix,
        "variants": [
            {"slug": "grid2x3", "topic": "数字矩阵", "matrix": [[1, 2, 3], [4, 5, 6]]},
            {"slug": "grid3x2", "topic": "三行两列", "matrix": [[2, 4], [6, 8], [10, 12]]},
            {"slug": "square3", "topic": "方阵练习", "matrix": [[1, 0, 2], [0, 3, 1], [4, 2, 0]]},
            {"slug": "wide", "topic": "宽矩阵", "matrix": [[5, 7, 9, 11], [2, 4, 6, 8]]},
            {"slug": "tall", "topic": "高矩阵", "matrix": [[10, 20], [30, 40], [50, 60], [70, 80]]},
        ],
    },
    {
        "slug": "set-compare",
        "title": "集合对比：{topic}",
        "desc": "用集合运算比较{topic}的两组数据，输出交集、差集、对称差与并集。",
        "tags": ["sets", "collections"],
        "build": _sets,
        "variants": [
            {"slug": "fruit", "topic": "水果篮子", "left": ["apple", "banana", "cherry", "date"], "right": ["banana", "date", "elderberry"]},
            {"slug": "evens", "topic": "偶数集合", "left": [2, 4, 6, 8, 10], "right": [4, 8, 12, 16]},
            {"slug": "colors", "topic": "颜色主题", "left": ["red", "green", "blue"], "right": ["blue", "yellow", "green", "purple"]},
            {"slug": "codes", "topic": "编号分组", "left": ["A1", "B2", "C3", "D4"], "right": ["B2", "D4", "E5"]},
            {"slug": "odd", "topic": "奇数区间", "left": [1, 3, 5, 7, 9, 11], "right": [5, 6, 7, 8, 9]},
        ],
    },
    {
        "slug": "zip-report",
        "title": "配对报表：{topic}",
        "desc": "用 zip 把{topic}的姓名与分数配对，生成字典并按及格线筛选。",
        "tags": ["zip", "dicts"],
        "build": _zip_report,
        "variants": [
            {"slug": "group", "topic": "小组评分", "names": ["林夏", "周远", "陈一", "苏禾"], "scores": [92, 88, 76, 95], "pass_line": 85},
            {"slug": "english", "topic": "英语测验", "names": ["Alice", "Bob", "Cara", "Dan"], "scores": [88, 59, 73, 91], "pass_line": 60},
            {"slug": "teams", "topic": "团队积分", "names": ["红队", "蓝队", "绿队"], "scores": [77, 84, 69], "pass_line": 80},
            {"slug": "monthly", "topic": "月度产出", "names": ["一月", "二月", "三月", "四月", "五月"], "scores": [12, 18, 9, 22, 15], "pass_line": 15},
            {"slug": "levels", "topic": "等级评定", "names": ["A", "B", "C", "D", "E"], "scores": [100, 95, 88, 76, 64], "pass_line": 80},
        ],
    },
    {
        "slug": "comprehension",
        "title": "推导式练习：{topic}",
        "desc": "用列表推导式筛选{topic}中的偶数并计算平方，比较普通循环与推导式写法。",
        "tags": ["comprehension", "lists"],
        "build": _comprehension,
        "variants": [
            {"slug": "one-ten", "topic": "偶数平方", "values": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "threshold": 3},
            {"slug": "medium", "topic": "中等数值", "values": [12, 7, 18, 5, 20, 3, 14, 9], "threshold": 8},
            {"slug": "all-even", "topic": "全偶数", "values": [2, 4, 6, 8, 10, 12], "threshold": 0},
            {"slug": "mixed", "topic": "混合数据", "values": [33, 18, 45, 22, 60, 51, 17], "threshold": 20},
            {"slug": "reverse", "topic": "倒序筛选", "values": [9, 8, 7, 6, 5, 4, 3, 2, 1], "threshold": 4},
        ],
    },
    {
        "slug": "formatting",
        "title": "格式化表格：{topic}",
        "desc": "用 f-string 对齐输出{topic}商品价格表，示范填充、精度与千分位格式。",
        "tags": ["formatting", "strings"],
        "build": _formatting,
        "variants": [
            {"slug": "devices", "topic": "电脑配件", "products": [("键盘", 199.0, 2), ("鼠标", 89.0, 3), ("显示器", 1299.0, 1)]},
            {"slug": "coffee", "topic": "咖啡补货", "products": [("咖啡豆", 68.0, 4), ("滤纸", 15.5, 10), ("杯子", 32.0, 2)]},
            {"slug": "stationery", "topic": "文具采购", "products": [("笔记本", 12.8, 20), ("签字笔", 6.5, 30)]},
            {"slug": "hardware", "topic": "五金耗材", "products": [("灯泡", 9.9, 12), ("插线板", 45.0, 3), ("电池", 2.5, 24)]},
            {"slug": "clothing", "topic": "服装清单", "products": [("T恤", 79.0, 5), ("帽子", 45.0, 2), ("袜子", 19.9, 8)]},
        ],
    },
    {
        "slug": "geometry",
        "title": "几何计算：{topic}",
        "desc": "计算{topic}中圆形、矩形与三角形的面积和周长，使用 math.pi 与海伦公式。",
        "tags": ["math", "geometry"],
        "build": _geometry,
        "variants": [
            {"slug": "basic", "topic": "圆形与矩形", "radius": 5, "width": 8, "height": 3, "triangle": (3, 4, 5)},
            {"slug": "decimal", "topic": "小数尺寸", "radius": 2.5, "width": 6, "height": 4.5, "triangle": (5, 6, 7)},
            {"slug": "large", "topic": "大尺寸场地", "radius": 10, "width": 12, "height": 9, "triangle": (8, 8, 8)},
            {"slug": "parts", "topic": "精密零件", "radius": 1.2, "width": 3.4, "height": 2.1, "triangle": (6, 8, 10)},
            {"slug": "triangle", "topic": "三角形专题", "radius": 7, "width": 15, "height": 6, "triangle": (7, 10, 13)},
        ],
    },
    {
        "slug": "text-stats",
        "title": "文本摘要：{topic}",
        "desc": "统计{topic}的句子数、词数、平均词长，并输出首字母缩写。",
        "tags": ["strings", "text"],
        "build": _text_stats,
        "variants": [
            {"slug": "product", "topic": "产品简介", "text": "Zzurvanaes publishes small Python programs. Every example runs in the browser. The library stays offline-friendly."},
            {"slug": "study", "topic": "学习笔记", "text": "Read one example each day. Change the data and rerun it. Small experiments build confidence quickly."},
            {"slug": "project", "topic": "项目说明", "text": "The editor keeps drafts locally. Saved snippets sync when you sign in. Public pages render on the server."},
            {"slug": "travel", "topic": "旅行记录", "text": "We walked through the old town at sunrise. The market opened slowly. Coffee tasted better after the rain."},
            {"slug": "tech", "topic": "技术短文", "text": "A worker isolates Python execution. Messages travel as structured events. Timeouts keep the page responsive."},
        ],
    },
    {
        "slug": "input-validation",
        "title": "输入校验：{topic}",
        "desc": "用正则与异常处理校验{topic}中的用户名规则，收集错误信息并输出合法名单。",
        "tags": ["regex", "validation"],
        "build": _validation,
        "variants": [
            {"slug": "batch-a", "topic": "首批账号", "candidates": ["alice", "bob_92", "Carol", "9lives", "ok", "good_name", "x", "django_5"]},
            {"slug": "batch-b", "topic": "后台账号", "candidates": ["root", "admin", "user_1", "BadName", "toolongusername_123", "dev_ops"]},
            {"slug": "batch-c", "topic": "服务账号", "candidates": ["api_client", "web-ui", "backend2", "Zzurvanaes", "cli", "worker_7"]},
            {"slug": "batch-d", "topic": "环境账号", "candidates": ["test_1", "test-2", "Test3", "prod_4", "qa", "staging_5"]},
            {"slug": "batch-e", "topic": "应用账号", "candidates": ["app", "server_01", "client_2", "ClientX", "db_admin", "cache"]},
        ],
    },
]


SIMPLE_EXAMPLES_ROUND12 = build_examples(
    difficulty="beginner",
    prefix="lib-simple",
    start=71,
    families=SIMPLE_FAMILIES,
)
"""Fifty beginner-friendly Python examples for the public library.

The examples deliberately stay inside the standard library so they run in the
browser kernel without downloading extra packages.  Each entry is validated and
seeded by ``library_examples.seed_library``.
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


SIMPLE_EXAMPLES = (
    _ex(
        "lib-simple-001-temperature",
        "温度转换：摄氏与华氏",
        "用函数在摄氏度与华氏度之间转换，并通过格式化输出保留一位小数。",
        ["numbers", "functions", "strings"],
        """
        def celsius_to_fahrenheit(celsius):
            return celsius * 9 / 5 + 32

        def fahrenheit_to_celsius(fahrenheit):
            return (fahrenheit - 32) * 5 / 9

        temperatures = [-10, 0, 25, 100]
        for celsius in temperatures:
            fahrenheit = celsius_to_fahrenheit(celsius)
            print(f"{celsius:>4}°C = {fahrenheit:>6.1f}°F")

        print("212°F =", f"{fahrenheit_to_celsius(212):.1f}°C")
        """,
    ),
    _ex(
        "lib-simple-002-string-stats",
        "字符串统计：字符、单词与元音",
        "遍历一段英文文本，统计字符数、单词数以及元音出现的次数。",
        ["strings", "loops"],
        """
        text = "Python makes text processing practical and fun"
        vowels = "aeiou"
        vowel_count = 0
        for character in text.lower():
            if character in vowels:
                vowel_count += 1

        words = text.split()
        print("原文:", text)
        print("字符数:", len(text))
        print("单词数:", len(words))
        print("元音数:", vowel_count)
        print("首字母缩写:", "".join(word[0].upper() for word in words))
        """,
    ),
    _ex(
        "lib-simple-003-palindrome",
        "回文检测：忽略大小写和标点",
        "提取字母和数字后比较正序与倒序，判断一句话是否为回文。",
        ["strings", "functions", "conditions"],
        """
        def normalize(text):
            return "".join(
                character.lower()
                for character in text
                if character.isalnum()
            )

        def is_palindrome(text):
            clean = normalize(text)
            return clean == clean[::-1]

        samples = [
            "A man, a plan, a canal: Panama",
            "Never odd or even",
            "Python is fun",
        ]
        for sample in samples:
            result = "是回文" if is_palindrome(sample) else "不是回文"
            print(f"{result}: {sample}")
        """,
    ),
    _ex(
        "lib-simple-004-word-frequency",
        "单词频率：统计最常见的词",
        "用字典累计单词出现次数，再按次数和字母顺序排序输出前五名。",
        ["strings", "dicts", "sorting"],
        """
        text = "the quick brown fox jumps over the lazy dog the fox"
        counts = {}
        for word in text.lower().split():
            counts[word] = counts.get(word, 0) + 1

        ranking = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
        for word, count in ranking[:5]:
            print(f"{word:<6} {count}")
        """,
    ),
    _ex(
        "lib-simple-005-deduplicate",
        "列表去重并保持原顺序",
        "使用集合记录已经见过的元素，在去重的同时保留第一次出现的顺序。",
        ["lists", "sets", "loops"],
        """
        items = ["苹果", "香蕉", "苹果", "橙子", "香蕉", "葡萄"]
        seen = set()
        unique = []
        for item in items:
            if item not in seen:
                seen.add(item)
                unique.append(item)

        print("原列表:", items)
        print("去重后:", unique)
        print("使用 set 可得到无序集合:", set(items))
        """,
    ),
    _ex(
        "lib-simple-006-list-slicing",
        "列表切片：首尾、步长与反转",
        "演示 Python 切片语法，快速取出前几个元素、最后几个元素和反向列表。",
        ["lists", "numbers"],
        """
        numbers = list(range(1, 21))
        print("全部:", numbers)
        print("前五个:", numbers[:5])
        print("最后三个:", numbers[-3:])
        print("偶数位置:", numbers[1::2])
        print("每个两个取一个:", numbers[::2])
        print("反转:", numbers[::-1])
        """,
    ),
    _ex(
        "lib-simple-007-tuple-unpacking",
        "元组解包：坐标与学生成绩",
        "利用元组解包同时读取多个值，并用 for 循环拆分姓名和分数。",
        ["tuples", "loops"],
        """
        point = (3, 4)
        x, y = point
        print(f"坐标: x={x}, y={y}, 距离平方={x * x + y * y}")

        students = [("小明", 92), ("小红", 88), ("小刚", 95)]
        total = 0
        for name, score in students:
            print(f"{name}: {score}")
            total += score
        print("平均分:", total / len(students))
        """,
    ),
    _ex(
        "lib-simple-008-dict-sorting",
        "字典排序：按成绩从高到低",
        "把字典转换成可排序的条目，并使用 key 参数按值排序。",
        ["dicts", "sorting", "functions"],
        """
        scores = {"小明": 92, "小红": 88, "小刚": 95, "小美": 79}
        by_score = sorted(scores.items(), key=lambda item: item[1], reverse=True)

        print("成绩排行:")
        for rank, (name, score) in enumerate(by_score, start=1):
            print(f"{rank}. {name:<3} {score}")
        print("最高分:", max(scores, key=scores.get))
        """,
    ),
    _ex(
        "lib-simple-009-set-operations",
        "集合运算：交集、并集与差集",
        "用集合表示选课名单，计算两门课的共同学生和独有学生。",
        ["sets", "loops"],
        """
        python_students = {"小明", "小红", "小刚", "小美"}
        math_students = {"小红", "小刚", "小华"}

        print("两门都选:", python_students & math_students)
        print("至少选一门:", python_students | math_students)
        print("只选 Python:", python_students - math_students)
        print("只选一门:", python_students ^ math_students)

        for name in sorted(python_students | math_students):
            print("-", name)
        """,
    ),
    _ex(
        "lib-simple-010-list-comprehension",
        "列表推导式：筛选与变换",
        "用列表推导式生成平方数、筛选偶数和展开二维矩阵。",
        ["lists", "loops", "numbers"],
        """
        numbers = range(1, 21)
        squares = [number * number for number in numbers]
        even_squares = [number * number for number in numbers if number % 2 == 0]
        matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
        flattened = [value for row in matrix for value in row]

        print("平方:", squares)
        print("偶数平方:", even_squares)
        print("矩阵展开:", flattened)
        print("平方和:", sum(squares))
        """,
    ),
    _ex(
        "lib-simple-011-generator-expression",
        "生成器表达式：惰性求和",
        "用生成器表达式按需计算，避免创建完整列表，并比较两种写法。",
        ["generators", "iterators", "numbers"],
        """
        numbers = range(1, 1_000_001)
        total = sum(number * number for number in numbers if number % 2)
        count = sum(1 for number in numbers if number % 3 == 0)

        print("奇数平方和:", total)
        print("三的倍数个数:", count)
        print("生成器是惰性的，不会一次性占用大列表内存。")
        """,
    ),
    _ex(
        "lib-simple-012-enumerate-zip",
        "enumerate 与 zip：并行遍历",
        "使用 enumerate 获取序号，使用 zip 同时遍历姓名和分数。",
        ["iterators", "lists", "loops"],
        """
        names = ["Ada", "Linus", "Grace"]
        scores = [95, 88, 91]

        print("成绩单:")
        for index, (name, score) in enumerate(zip(names, scores), start=1):
            print(f"{index}. {name:<6} {score}")

        pairs = list(zip(names, scores))
        print("配对结果:", pairs)
        """,
    ),
    _ex(
        "lib-simple-013-multiplication-table",
        "九九乘法表：循环与格式化",
        "用嵌套循环生成九九乘法表，并用字符串的格式化宽度对齐。",
        ["loops", "numbers", "strings"],
        """
        for row in range(1, 10):
            cells = []
            for column in range(1, row + 1):
                cells.append(f"{column}x{row}={column * row:2d}")
            print(" ".join(cells))
        """,
    ),
    _ex(
        "lib-simple-014-fizzbuzz",
        "FizzBuzz：条件分支练习",
        "根据数字能否被 3、5 或 15 整除输出不同文本，是经典的条件分支练习。",
        ["conditions", "loops", "numbers"],
        """
        for number in range(1, 31):
            if number % 15 == 0:
                label = "FizzBuzz"
            elif number % 3 == 0:
                label = "Fizz"
            elif number % 5 == 0:
                label = "Buzz"
            else:
                label = str(number)
            print(label, end=" ")
        print()
        """,
    ),
    _ex(
        "lib-simple-015-bubble-sort",
        "冒泡排序：观察交换过程",
        "实现冒泡排序，并在每轮结束时输出列表，帮助理解排序过程。",
        ["sorting", "lists", "functions"],
        """
        def bubble_sort(values):
            items = list(values)
            for end in range(len(items) - 1, 0, -1):
                swapped = False
                for index in range(end):
                    if items[index] > items[index + 1]:
                        items[index], items[index + 1] = (
                            items[index + 1],
                            items[index],
                        )
                        swapped = True
                print(f"第 {len(items) - end} 轮:", items)
                if not swapped:
                    break
            return items

        data = [5, 2, 9, 1, 5, 6]
        print("排序结果:", bubble_sort(data))
        """,
    ),
    _ex(
        "lib-simple-016-binary-search",
        "二分查找：在有序列表中定位",
        "通过不断缩小搜索区间，在有序列表中以对数复杂度查找目标值。",
        ["search", "lists", "functions"],
        """
        def binary_search(values, target):
            low, high = 0, len(values) - 1
            steps = 0
            while low <= high:
                steps += 1
                middle = (low + high) // 2
                if values[middle] == target:
                    return middle, steps
                if values[middle] < target:
                    low = middle + 1
                else:
                    high = middle - 1
            return -1, steps

        ordered = [3, 8, 12, 19, 27, 35, 48, 61]
        for target in (19, 7):
            index, steps = binary_search(ordered, target)
            if index == -1:
                print(f"{target}: 未找到，共比较 {steps} 次")
            else:
                print(f"{target}: 索引 {index}，共比较 {steps} 次")
        """,
    ),
    _ex(
        "lib-simple-017-recursive-factorial",
        "递归阶乘：函数调用自身",
        "用递归实现阶乘，并加入输入检查，展示递归的终止条件。",
        ["recursion", "functions", "numbers"],
        """
        def factorial(number):
            if number < 0:
                raise ValueError("阶乘不适用于负数")
            if number < 2:
                return 1
            return number * factorial(number - 1)

        for number in range(8):
            print(f"{number}! = {factorial(number)}")

        try:
            factorial(-1)
        except ValueError as error:
            print("错误提示:", error)
        """,
    ),
    _ex(
        "lib-simple-018-fibonacci-generator",
        "斐波那契生成器：按需产生数列",
        "使用 yield 生成不超过指定上限的斐波那契数，并转换为列表查看。",
        ["generators", "numbers", "iterators"],
        """
        def fibonacci(limit):
            current, following = 0, 1
            while current <= limit:
                yield current
                current, following = following, current + following

        values = list(fibonacci(100))
        print("数列:", values)
        print("个数:", len(values))
        print("偶数项:", [value for value in values if value % 2 == 0])
        """,
    ),
    _ex(
        "lib-simple-019-prime-sieve",
        "素数筛：埃拉托色尼筛法",
        "使用布尔数组标记合数，快速找出指定范围内的所有素数。",
        ["numbers", "math", "lists"],
        """
        def primes_upto(limit):
            if limit < 2:
                return []
            sieve = [True] * (limit + 1)
            sieve[0] = sieve[1] = False
            for number in range(2, int(limit ** 0.5) + 1):
                if sieve[number]:
                    for multiple in range(number * number, limit + 1, number):
                        sieve[multiple] = False
            return [number for number, prime in enumerate(sieve) if prime]

        primes = primes_upto(50)
        print("50 以内的素数:", primes)
        print("素数个数:", len(primes))
        """,
    ),
    _ex(
        "lib-simple-020-gcd-lcm",
        "最大公约数与最小公倍数",
        "使用 math.gcd 计算最大公约数，再通过公式求最小公倍数。",
        ["math", "numbers", "functions"],
        """
        from math import gcd

        def lcm(first, second):
            return first // gcd(first, second) * second

        pairs = [(12, 18), (35, 49), (17, 19)]
        for first, second in pairs:
            print(
                f"{first} 和 {second}: "
                f"gcd={gcd(first, second)}, lcm={lcm(first, second)}"
            )
        """,
    ),
    _ex(
        "lib-simple-021-combinations",
        "排列与组合：从阶乘到 math.comb",
        "用 math.comb 和 math.perm 计算组合数与排列数，并打印常见结果。",
        ["math", "numbers"],
        """
        from math import comb, perm

        for total, chosen in [(5, 2), (10, 3), (52, 5)]:
            print(
                f"C({total}, {chosen}) = {comb(total, chosen)}, "
                f"P({total}, {chosen}) = {perm(total, chosen)}"
            )

        print("抛 10 次硬币恰好 5 次正面的组合数:", comb(10, 5))
        """,
    ),
    _ex(
        "lib-simple-022-statistics-basics",
        "统计基础：均值、中位数与众数",
        "使用 statistics 模块计算一组成绩的集中趋势和标准差。",
        ["statistics", "lists", "math"],
        """
        from statistics import mean, median, mode, stdev

        scores = [78, 85, 92, 85, 96, 70, 85, 88]
        print("成绩:", scores)
        print("均值:", round(mean(scores), 2))
        print("中位数:", median(scores))
        print("众数:", mode(scores))
        print("样本标准差:", round(stdev(scores), 2))
        print("最高/最低:", max(scores), min(scores))
        """,
    ),
    _ex(
        "lib-simple-023-decimal-money",
        "Decimal 精确计算金额",
        "使用 Decimal 进行十进制金额计算，并按四舍五入保留两位小数。",
        ["numbers", "math", "strings"],
        """
        from decimal import Decimal, ROUND_HALF_UP

        price = Decimal("19.99")
        quantity = Decimal("3")
        tax_rate = Decimal("0.08")

        subtotal = price * quantity
        tax = (subtotal * tax_rate).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )
        total = (subtotal + tax).quantize(Decimal("0.01"))

        print("单价:", price)
        print("数量:", quantity)
        print("小计:", subtotal)
        print("税额:", tax)
        print("合计:", total)
        """,
    ),
    _ex(
        "lib-simple-024-fractions",
        "分数运算：保持精确比例",
        "使用 Fraction 精确表示分数，完成加减乘除并化简结果。",
        ["numbers", "math"],
        """
        from fractions import Fraction

        first = Fraction(3, 4)
        second = Fraction(5, 6)

        print("分数 1:", first)
        print("分数 2:", second)
        print("加法:", first + second)
        print("减法:", first - second)
        print("乘法:", first * second)
        print("除法:", first / second)
        print("小数形式:", float(first / second))
        """,
    ),
    _ex(
        "lib-simple-025-date-difference",
        "日期差：相距多少天",
        "使用 date 对象计算两个日期之间的天数、周数和工作日数量。",
        ["dates", "numbers"],
        """
        from datetime import date

        start = date(2026, 1, 1)
        end = date(2026, 11, 24)
        difference = end - start

        print("开始日期:", start.isoformat())
        print("结束日期:", end.isoformat())
        print("相差天数:", difference.days)
        print("约等于周数:", difference.days // 7)
        print("结束日期是星期:", end.isoweekday())
        print("是否闰年:", end.year % 4 == 0)
        """,
    ),
    _ex(
        "lib-simple-026-countdown",
        "倒计时：距离目标还有多久",
        "用 datetime 计算目标时间与当前时间之间的天、小时和分钟。",
        ["dates", "strings"],
        """
        from datetime import datetime

        now = datetime(2026, 11, 24, 9, 0, 0)
        target = datetime(2027, 1, 1, 0, 0, 0)
        remaining = target - now

        total_seconds = int(remaining.total_seconds())
        days, rest = divmod(total_seconds, 86400)
        hours, rest = divmod(rest, 3600)
        minutes, seconds = divmod(rest, 60)

        print("当前:", now.strftime("%Y-%m-%d %H:%M"))
        print("目标:", target.strftime("%Y-%m-%d %H:%M"))
        print(f"剩余: {days} 天 {hours} 小时 {minutes} 分 {seconds} 秒")
        """,
    ),
    _ex(
        "lib-simple-027-json-roundtrip",
        "JSON 序列化与反序列化",
        "把字典转换成 JSON 文本，再读取回来，并访问嵌套字段。",
        ["json", "strings", "dicts"],
        """
        import json

        profile = {
            "name": "Ada",
            "age": 36,
            "languages": ["Python", "C", "Math"],
            "active": True,
        }
        encoded = json.dumps(profile, ensure_ascii=False, indent=2)
        decoded = json.loads(encoded)

        print(encoded)
        print("姓名:", decoded["name"])
        print("语言数量:", len(decoded["languages"]))
        print("是否活跃:", decoded["active"])
        """,
    ),
    _ex(
        "lib-simple-028-csv-memory",
        "内存中的 CSV 读写",
        "使用 StringIO 模拟文件，把列表写入 CSV，再用 DictReader 读取。",
        ["csv", "files", "strings"],
        """
        import csv
        from io import StringIO

        rows = [
            {"name": "小明", "score": 92},
            {"name": "小红", "score": 88},
            {"name": "小刚", "score": 95},
        ]

        buffer = StringIO()
        writer = csv.DictWriter(buffer, fieldnames=["name", "score"])
        writer.writeheader()
        writer.writerows(rows)

        print(buffer.getvalue().strip())
        buffer.seek(0)
        for row in csv.DictReader(buffer):
            print(f"{row['name']}: {row['score']} 分")
        """,
    ),
    _ex(
        "lib-simple-029-textwrap",
        "文本换行与摘要",
        "使用 textwrap 把长段落格式化为指定宽度，并生成简短摘要。",
        ["text", "strings"],
        """
        import textwrap

        paragraph = (
            "Python 的标准库提供了许多开箱即用的文本处理工具。"
            "合理使用 textwrap 能让终端输出更整齐，也能快速生成摘要。"
        )
        print(textwrap.fill(paragraph, width=24))
        print("-" * 24)
        print(textwrap.shorten(paragraph, width=30, placeholder="..."))
        print("缩进示例:")
        print(textwrap.indent("第一行\\n第二行", prefix="  "))
        """,
    ),
    _ex(
        "lib-simple-030-regex-email",
        "正则表达式：提取邮箱地址",
        "使用 re.findall 和简单的邮箱模式，从一段文本中提取所有地址。",
        ["regex", "strings"],
        """
        import re

        text = (
            "联系 alice@example.com 或 bob.smith+news@mail.example.org，"
            "也可以发到 team@zzurvanaes.info。"
        )
        pattern = r"[\\w.+-]+@[\\w.-]+\\.[A-Za-z]{2,}"
        emails = re.findall(pattern, text)

        print("原文:", text)
        print("找到的邮箱:")
        for email in emails:
            print("-", email)
        print("数量:", len(emails))
        """,
    ),
    _ex(
        "lib-simple-031-regex-mask",
        "正则替换：手机号脱敏",
        "使用捕获组和 re.sub 把手机号中间四位替换为星号。",
        ["regex", "text", "strings"],
        """
        import re

        text = "客服电话 13812345678，备用号码 13987654321。"
        pattern = r"(\\d{3})\\d{4}(\\d{4})"
        masked = re.sub(pattern, r"\\1****\\2", text)

        print("原文:", text)
        print("脱敏:", masked)
        print("替换次数:", len(re.findall(pattern, text)))
        """,
    ),
    _ex(
        "lib-simple-032-try-except",
        "异常处理：安全的除法函数",
        "捕获 ZeroDivisionError 和 TypeError，让函数在出错时返回可读结果。",
        ["errors", "functions", "numbers"],
        """
        def safe_divide(first, second):
            try:
                return first / second
            except ZeroDivisionError:
                return "不能除以零"
            except TypeError:
                return "请输入数字"

        cases = [(10, 2), (7, 0), ("a", 2)]
        for first, second in cases:
            print(f"{first!r} / {second!r} => {safe_divide(first, second)}")
        """,
    ),
    _ex(
        "lib-simple-033-custom-exception",
        "自定义异常：余额不足",
        "定义自己的异常类，在账户余额不足时抛出并捕获它。",
        ["errors", "classes", "numbers"],
        """
        class BalanceError(Exception):
            pass

        class Account:
            def __init__(self, balance):
                self.balance = balance

            def withdraw(self, amount):
                if amount > self.balance:
                    raise BalanceError(
                        f"余额不足: 需要 {amount}, 只有 {self.balance}"
                    )
                self.balance -= amount
                return self.balance

        account = Account(100)
        print("取款 30 后余额:", account.withdraw(30))
        try:
            account.withdraw(200)
        except BalanceError as error:
            print("捕获异常:", error)
        """,
    ),
    _ex(
        "lib-simple-034-keyword-arguments",
        "函数参数：默认值与关键字参数",
        "演示位置参数、默认参数和仅关键字参数，让函数调用更清晰。",
        ["functions", "strings"],
        """
        def make_profile(name, *, age=None, city="未知"):
            parts = [f"姓名: {name}"]
            if age is not None:
                parts.append(f"年龄: {age}")
            parts.append(f"城市: {city}")
            return "，".join(parts)

        print(make_profile("Ada", age=36, city="London"))
        print(make_profile("Linus"))
        print(make_profile("Grace", city="New York"))
        """,
    ),
    _ex(
        "lib-simple-035-decorator-timing",
        "装饰器：测量函数耗时",
        "编写一个计时装饰器，在不修改原函数代码的情况下输出运行耗时。",
        ["functions", "iterators"],
        """
        from functools import wraps
        from time import perf_counter

        def timed(function):
            @wraps(function)
            def wrapper(*args, **kwargs):
                start = perf_counter()
                result = function(*args, **kwargs)
                elapsed = (perf_counter() - start) * 1000
                print(f"{function.__name__} 用时 {elapsed:.3f} ms")
                return result
            return wrapper

        @timed
        def sum_squares(limit):
            return sum(number * number for number in range(limit))

        print("结果:", sum_squares(100_000))
        """,
    ),
    _ex(
        "lib-simple-036-closure-counter",
        "闭包：带状态的计数器",
        "利用闭包保存内部状态，创建两个互不影响的计数器。",
        ["functions", "numbers"],
        """
        def make_counter(start=0):
            count = start

            def counter(step=1):
                nonlocal count
                count += step
                return count

            return counter

        first = make_counter()
        second = make_counter(100)

        print(first(), first(), first(5))
        print(second(), second(10))
        print("两个闭包的状态互不影响。")
        """,
    ),
    _ex(
        "lib-simple-037-dataclass",
        "dataclass：更简洁的数据类",
        "使用 dataclass 自动生成初始化方法，并定义计算属性。",
        ["classes", "functions", "strings"],
        """
        from dataclasses import dataclass, field

        @dataclass
        class Book:
            title: str
            author: str
            tags: list[str] = field(default_factory=list)

            def label(self):
                tag_text = "、".join(self.tags) if self.tags else "未分类"
                return f"{self.title} · {self.author} [{tag_text}]"

        books = [
            Book("流畅的 Python", "Luciano Ramalho", ["python", "advanced"]),
            Book("算法图解", "Aditya Bhargava"),
        ]
        for book in books:
            print(book.label())
        print(books[0])
        """,
    ),
    _ex(
        "lib-simple-038-enum-status",
        "枚举：任务状态机",
        "用 Enum 表示任务状态，并通过字典和枚举值组织状态流转。",
        ["classes", "strings", "dicts"],
        """
        from enum import Enum

        class Status(Enum):
            TODO = "待办"
            DOING = "进行中"
            DONE = "完成"

        next_status = {
            Status.TODO: Status.DOING,
            Status.DOING: Status.DONE,
            Status.DONE: Status.DONE,
        }

        status = Status.TODO
        for step in range(4):
            print(f"第 {step + 1} 步: {status.value}")
            status = next_status[status]
        """,
    ),
    _ex(
        "lib-simple-039-context-manager",
        "上下文管理器：自动计时与清理",
        "使用 @contextmanager 创建计时器，with 代码块结束后自动输出耗时。",
        ["functions", "iterators", "numbers"],
        """
        from contextlib import contextmanager
        from time import perf_counter

        @contextmanager
        def timer(label):
            start = perf_counter()
            try:
                yield
            finally:
                elapsed = (perf_counter() - start) * 1000
                print(f"{label}: {elapsed:.3f} ms")

        with timer("计算平方和"):
            total = sum(number * number for number in range(200_000))
        print("结果:", total)
        """,
    ),
    _ex(
        "lib-simple-040-file-roundtrip",
        "临时文件：写入并读取文本",
        "在临时目录中创建文件，写入多行文本后再读取并统计行数。",
        ["files", "text", "strings"],
        """
        from pathlib import Path
        from tempfile import TemporaryDirectory

        with TemporaryDirectory() as directory:
            path = Path(directory) / "notes.txt"
            path.write_text("第一行\\n第二行\\n第三行\\n", encoding="utf-8")
            content = path.read_text(encoding="utf-8")
            lines = content.splitlines()

            print("文件:", path.name)
            print("内容:")
            for line in lines:
                print("-", line)
            print("行数:", len(lines))
            print("字节数:", path.stat().st_size)
        """,
    ),
    _ex(
        "lib-simple-041-path-parts",
        "pathlib：拆解路径信息",
        "使用 Path 读取文件名、后缀和父目录，避免手工拼接字符串。",
        ["files", "strings", "lists"],
        """
        from pathlib import Path

        paths = [
            Path("data/report.csv"),
            Path("notes.txt"),
            Path("assets/images/logo.png"),
        ]
        for path in paths:
            print(
                f"文件={path.name:<12} "
                f"后缀={path.suffix:<5} "
                f"目录={path.parent}"
            )

        joined = Path("data") / "2026" / "summary.txt"
        print("拼接结果:", joined)
        print("是否为绝对路径:", joined.is_absolute())
        """,
    ),
    _ex(
        "lib-simple-042-random-sampling",
        "随机抽样：固定种子可复现",
        "使用 random.Random 设置固定种子，生成可重复的随机结果。",
        ["random", "lists", "numbers"],
        """
        import random

        rng = random.Random(42)
        numbers = [rng.randint(1, 100) for _ in range(8)]
        print("随机数:", numbers)
        print("抽样 3 个:", rng.sample(numbers, 3))
        rng.shuffle(numbers)
        print("洗牌后:", numbers)
        print("选择其中一个:", rng.choice(numbers))
        """,
    ),
    _ex(
        "lib-simple-043-password-generator",
        "密码生成器：使用 secrets",
        "使用 secrets 模块和字符集合生成随机密码，避免使用可预测的随机数。",
        ["random", "strings", "functions"],
        """
        import secrets
        import string

        alphabet = string.ascii_letters + string.digits + "!@#$%&*"
        def generate_password(length=12):
            return "".join(secrets.choice(alphabet) for _ in range(length))

        print("12 位密码:", generate_password())
        print("16 位密码:", generate_password(16))
        print("密码长度:", len(generate_password(20)))
        """,
    ),
    _ex(
        "lib-simple-044-itertools",
        "itertools：组合、排列与笛卡尔积",
        "使用 itertools 快速生成组合、排列和多个集合的笛卡尔积。",
        ["iterators", "lists", "math"],
        """
        from itertools import combinations, permutations, product

        colors = ["红", "绿", "蓝"]
        print("两两组合:", list(combinations(colors, 2)))
        print("三个排列:", list(permutations(colors, 2)))

        sizes = ["S", "M"]
        print("所有搭配:")
        for color, size in product(colors, sizes):
            print(f"- {color}{size}")
        """,
    ),
    _ex(
        "lib-simple-045-counter",
        "Counter：快速统计出现次数",
        "使用 collections.Counter 统计单词和字符，并输出最常见的项目。",
        ["collections", "dicts", "strings"],
        """
        from collections import Counter

        text = "apple banana apple cherry banana apple"
        words = Counter(text.split())
        letters = Counter(character for character in text if character != " ")

        print("单词计数:", words)
        print("最常见的两个单词:", words.most_common(2))
        print("最常见的三个字母:", letters.most_common(3))
        print("apple 出现次数:", words["apple"])
        """,
    ),
    _ex(
        "lib-simple-046-deque-queue",
        "deque：高效的双端队列",
        "使用 collections.deque 模拟任务队列，从右侧加入、左侧取出。",
        ["collections", "lists", "iterators"],
        """
        from collections import deque

        queue = deque(["任务 A", "任务 B"])
        queue.append("任务 C")
        queue.appendleft("紧急任务")

        print("当前队列:", list(queue))
        while queue:
            task = queue.popleft()
            print("处理:", task)
        print("队列是否为空:", not queue)
        """,
    ),
    _ex(
        "lib-simple-047-multi-field-sort",
        "排序：按多个字段排列记录",
        "使用 key 函数和元组，按分数降序、姓名升序排列学生记录。",
        ["sorting", "tuples", "functions"],
        """
        records = [
            ("小明", 92, 18),
            ("小红", 92, 17),
            ("小刚", 85, 19),
            ("小美", 95, 18),
        ]

        by_score = sorted(records, key=lambda item: (-item[1], item[0]))
        by_age = sorted(records, key=lambda item: (item[2], item[0]))

        print("按分数降序、姓名升序:")
        for name, score, age in by_score:
            print(f"{name:<3} {score} 分 {age} 岁")

        print("按年龄升序:")
        for name, score, age in by_age:
            print(f"{age} 岁: {name}")
        """,
    ),
    _ex(
        "lib-simple-048-dict-merge",
        "字典合并与批量更新",
        "使用解包合并字典，并用 update 批量覆盖配置项。",
        ["dicts", "strings"],
        """
        default_config = {
            "theme": "dark",
            "language": "zh-CN",
            "font_size": 14,
        }
        user_config = {"language": "en", "font_size": 18}

        merged = {**default_config, **user_config}
        print("默认配置:", default_config)
        print("用户配置:", user_config)
        print("合并结果:", merged)

        default_config.update({"theme": "light", "show_line_numbers": True})
        print("更新后:", default_config)
        """,
    ),
    _ex(
        "lib-simple-049-template-format",
        "字符串模板：批量生成消息",
        "使用 str.format 和 f-string 生成带占位符的欢迎消息。",
        ["strings", "loops", "functions"],
        """
        template = "欢迎 {name}，您有 {count} 条新消息。"
        users = [("Ada", 3), ("Linus", 0), ("Grace", 7)]

        for name, count in users:
            if count:
                message = template.format(name=name, count=count)
            else:
                message = f"欢迎 {name}，暂时没有新消息。"
            print(message)

        print("左对齐示例:", f"{'Python':<10}|")
        print("数字补零示例:", f"{42:05d}")
        """,
    ),
    _ex(
        "lib-simple-050-gradebook",
        "综合练习：学生成绩统计",
        "用列表、字典和循环计算每位学生的平均分、最高分与通过状态。",
        ["lists", "dicts", "statistics", "functions"],
        """
        students = [
            {"name": "小明", "scores": [92, 88, 95]},
            {"name": "小红", "scores": [78, 85, 90]},
            {"name": "小刚", "scores": [56, 62, 58]},
        ]

        for student in students:
            scores = student["scores"]
            average = sum(scores) / len(scores)
            status = "通过" if average >= 60 else "未通过"
            print(
                f"{student['name']}: 平均 {average:.1f}，"
                f"最高 {max(scores)}，{status}"
            )

        all_scores = [score for student in students for score in student["scores"]]
        print("全班平均:", round(sum(all_scores) / len(all_scores), 1))
        """,
    ),
)
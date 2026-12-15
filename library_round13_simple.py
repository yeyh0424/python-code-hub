"""One hundred seventy additional beginner examples for round 13.

Seventeen self-contained families cover everyday data tasks: unit conversion,
checkout totals, recipes, password auditing, dates, number systems and plain
text processing.  Each family is expanded with ten themed datasets and only
uses the Python standard library, so every snippet runs in the browser kernel.
"""

from __future__ import annotations

from library_round12_common import build_examples, render


def _temperature(variant):
    return render(
        """
        readings = __DATA__
        print(f"{'城市':<8}{'摄氏':>8}{'华氏':>9}{'开尔文':>11}")
        print("-" * 36)
        for city, celsius in readings:
            fahrenheit = celsius * 9 / 5 + 32
            kelvin = celsius + 273.15
            print(f"{city:<8}{celsius:>8.1f}{fahrenheit:>9.1f}{kelvin:>11.2f}")
        average = sum(value for _, value in readings) / len(readings)
        warmest = max(readings, key=lambda item: item[1])
        coolest = min(readings, key=lambda item: item[1])
        print(f"平均气温: {average:.2f}°C")
        print(f"最暖: {warmest[0]} {warmest[1]}°C；最凉: {coolest[0]} {coolest[1]}°C")
        """,
        data=repr(variant["readings"]),
    )


def _cart(variant):
    return render(
        """
        items = __ITEMS__
        coupon = __COUPON__
        tax_rate = __TAX__
        subtotal = 0.0
        print(f"{'商品':<10}{'单价':>8}{'数量':>6}{'小计':>10}")
        for name, price, quantity in items:
            line_total = price * quantity
            subtotal += line_total
            print(f"{name:<10}{price:>8.2f}{quantity:>6}{line_total:>10.2f}")
        discount = min(coupon, subtotal)
        taxable = subtotal - discount
        tax = taxable * tax_rate
        total = taxable + tax
        print("-" * 34)
        print(f"商品小计: {subtotal:.2f}")
        print(f"优惠减免: -{discount:.2f}")
        print(f"税费({tax_rate:.0%}): {tax:.2f}")
        print(f"应付总额: {total:.2f}")
        cheapest = min(items, key=lambda item: item[1])
        print(f"单价最低: {cheapest[0]} ({cheapest[1]:.2f})")
        """,
        items=repr(variant["items"]),
        coupon=repr(variant["coupon"]),
        tax=repr(variant["tax"]),
    )


def _recipe(variant):
    return render(
        """
        base_servings = __BASE__
        target_servings = __TARGET__
        ingredients = __DATA__
        factor = target_servings / base_servings
        print(f"食谱从 {base_servings} 人份调整为 {target_servings} 人份")
        print(f"换算系数: {factor:.2f}")
        print(f"{'食材':<10}{'原用量':>10}{'新用量':>10}  单位")
        for name, amount, unit in ingredients:
            scaled = amount * factor
            print(f"{name:<10}{amount:>10.2f}{scaled:>10.2f}  {unit}")
        print("提示: 调味料可先按 80% 加入，试味后再补。")
        """,
        base=repr(variant["base"]),
        target=repr(variant["target"]),
        data=repr(variant["ingredients"]),
    )


def _password_audit(variant):
    return render(
        """
        import math
        import string

        accounts = __DATA__
        for label, password in accounts:
            classes = 0
            classes += any(char.islower() for char in password)
            classes += any(char.isupper() for char in password)
            classes += any(char.isdigit() for char in password)
            classes += any(char in string.punctuation for char in password)
            pool = 0
            if any(char.islower() for char in password):
                pool += 26
            if any(char.isupper() for char in password):
                pool += 26
            if any(char.isdigit() for char in password):
                pool += 10
            if any(char in string.punctuation for char in password):
                pool += len(string.punctuation)
            entropy = len(password) * math.log2(pool) if pool else 0
            if len(password) < 8 or classes < 2:
                grade = "弱"
            elif len(password) >= 12 and classes >= 3 and entropy >= 70:
                grade = "强"
            else:
                grade = "中"
            print(f"{label:<8} 长度={len(password):>2} 类型={classes} 熵≈{entropy:>6.1f} bit 评级={grade}")
        print("建议: 至少 12 位，并混合大小写、数字与符号。")
        """,
        data=repr(variant["accounts"]),
    )


def _time_format(variant):
    return render(
        """
        samples = __DATA__

        def split_seconds(total):
            days, remainder = divmod(total, 86400)
            hours, remainder = divmod(remainder, 3600)
            minutes, seconds = divmod(remainder, 60)
            return days, hours, minutes, seconds

        print(f"{'任务':<12}{'秒':>8}  拆分结果")
        for label, seconds in samples:
            days, hours, minutes, rest = split_seconds(seconds)
            print(f"{label:<12}{seconds:>8}  {days}天 {hours:02d}:{minutes:02d}:{rest:02d}")
        total = sum(seconds for _, seconds in samples)
        days, hours, minutes, seconds = split_seconds(total)
        share = total / len(samples)
        print(f"总计 {total} 秒 = {days}天 {hours:02d}:{minutes:02d}:{seconds:02d}")
        print(f"平均每项 {share:.1f} 秒")
        """,
        data=repr(variant["samples"]),
    )


def _calendar(variant):
    return render(
        """
        import calendar
        from datetime import date

        years = __YEARS__
        month = __MONTH__
        day = __DAY__
        weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
        for year in years:
            leap = "闰年" if calendar.isleap(year) else "平年"
            february = calendar.monthrange(year, 2)[1]
            print(f"{year}: {leap}，二月 {february} 天")
        for year in years[:3]:
            weekday = weekdays[date(year, month, day).weekday()]
            print(f"{year}-{month:02d}-{day:02d} 是{weekday}")
        print(calendar.month(years[0], month))
        """,
        years=repr(variant["years"]),
        month=repr(variant["month"]),
        day=repr(variant["day"]),
    )


def _roman(variant):
    return render(
        """
        VALUES = (
            (1000, "M"), (900, "CM"), (500, "D"), (400, "CD"),
            (100, "C"), (90, "XC"), (50, "L"), (40, "XL"),
            (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I"),
        )
        DIGITS = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}

        def to_roman(number):
            result = []
            for value, symbol in VALUES:
                while number >= value:
                    result.append(symbol)
                    number -= value
            return "".join(result)

        def from_roman(text):
            total = 0
            previous = 0
            for symbol in reversed(text):
                value = DIGITS[symbol]
                total += -value if value < previous else value
                previous = max(previous, value)
            return total

        numbers = __DATA__
        for number in numbers:
            text = to_roman(number)
            print(f"{number:>4} => {text:<16} 回读={from_roman(text)}")
        print("转换数量:", len(numbers))
        """,
        data=repr(variant["numbers"]),
    )


def _base_convert(variant):
    return render(
        """
        numbers = __DATA__
        mask = __MASK__
        print(f"{'十进制':>8}{'二进制':>18}{'八进制':>10}{'十六进制':>10}{'位数':>6}")
        for number in numbers:
            print(f"{number:>8}{bin(number):>18}{oct(number):>10}{hex(number).upper():>10}{number.bit_length():>6}")
        total = 0
        for number in numbers:
            total |= number
        print(f"按位或: {total} = {bin(total)}")
        print(f"与掩码 {mask} 异或: {total ^ mask} = {bin(total ^ mask)}")
        print("1 的位数:", sum(bin(number).count("1") for number in numbers))
        """,
        data=repr(variant["numbers"]),
        mask=repr(variant["mask"]),
    )


def _dice(variant):
    return render(
        """
        import random
        from collections import Counter

        rng = random.Random(__SEED__)
        sides = __SIDES__
        rolls = __ROLLS__
        results = [rng.randint(1, sides) for _ in range(rolls)]
        counts = Counter(results)
        average = sum(results) / len(results)
        print(f"{sides} 面骰子投掷 {rolls} 次，随机种子 {__SEED__}")
        for face in range(1, sides + 1):
            count = counts[face]
            bar = "█" * round(count / rolls * 40)
            print(f"{face:>2}: {count:>4} {count / rolls:>6.1%} {bar}")
        print(f"平均值={average:.2f} 最大={max(results)} 最小={min(results)}")
        print("唯一结果数:", len(counts))
        """,
        seed=repr(variant["seed"]),
        sides=repr(variant["sides"]),
        rolls=repr(variant["rolls"]),
    )


def _bmi(variant):
    return render(
        """
        people = __DATA__
        print(f"{'姓名':<8}{'身高m':>8}{'体重kg':>9}{'BMI':>7}  分类")
        for name, height, weight in people:
            bmi = weight / (height * height)
            if bmi < 18.5:
                category = "偏瘦"
            elif bmi < 24:
                category = "正常"
            elif bmi < 28:
                category = "偏重"
            else:
                category = "肥胖"
            low = 18.5 * height * height
            high = 24 * height * height
            print(f"{name:<8}{height:>8.2f}{weight:>9.1f}{bmi:>7.2f}  {category}")
            print(f"  正常体重范围: {low:.1f}–{high:.1f} kg")
        normal = sum(1 for _, height, weight in people if 18.5 <= weight / height ** 2 < 24)
        print(f"正常范围人数: {normal}/{len(people)}")
        """,
        data=repr(variant["people"]),
    )


def _grades(variant):
    return render(
        """
        students = __DATA__
        pass_line = __PASS__

        def letter(score):
            if score >= 90:
                return "A"
            if score >= 80:
                return "B"
            if score >= 70:
                return "C"
            if score >= 60:
                return "D"
            return "F"

        points = {"A": 4.0, "B": 3.0, "C": 2.0, "D": 1.0, "F": 0.0}
        total_points = 0.0
        for name, score in sorted(students, key=lambda item: -item[1]):
            grade = letter(score)
            total_points += points[grade]
            state = "通过" if score >= pass_line else "未通过"
            print(f"{name:<8}{score:>5}  {grade}  {state}")
        average = sum(score for _, score in students) / len(students)
        passed = sum(1 for _, score in students if score >= pass_line)
        print(f"平均分: {average:.1f}  GPA: {total_points / len(students):.2f}")
        print(f"及格: {passed}/{len(students)} ({passed / len(students):.0%})")
        print("最高分:", max(students, key=lambda item: item[1])[0])
        """,
        data=repr(variant["students"]),
        **{"pass": repr(variant["pass_line"])},
    )


def _primes(variant):
    return render(
        """
        numbers = __DATA__

        def factorize(number):
            factors = []
            divisor = 2
            while divisor * divisor <= number:
                while number % divisor == 0:
                    factors.append(divisor)
                    number //= divisor
                divisor += 1
            if number > 1:
                factors.append(number)
            return factors

        def divisors(number):
            result = set()
            for value in range(1, int(number ** 0.5) + 1):
                if number % value == 0:
                    result.add(value)
                    result.add(number // value)
            return sorted(result)

        for number in numbers:
            factors = factorize(number)
            values = divisors(number)
            phi = number
            for prime in set(factors):
                phi = phi // prime * (prime - 1)
            print(f"{number}: 质因数={factors} 约数={values}")
            print(f"  约数个数={len(values)} 欧拉φ={phi} 是否素数={len(factors) == 1}")
        """,
        data=repr(variant["numbers"]),
    )


def _list_tools(variant):
    return render(
        """
        values = __DATA__
        size = __SIZE__
        shift = __SHIFT__
        nested = __NESTED__
        chunks = [values[index:index + size] for index in range(0, len(values), size)]
        rotated = values[-shift:] + values[:-shift] if shift else values[:]
        flattened = [item for group in nested for item in group]
        print("原始:", values)
        print(f"每 {size} 个分组:", chunks)
        print(f"左移 {shift} 位:", rotated)
        print("嵌套扁平化:", flattened)
        print("去重保序:", list(dict.fromkeys(flattened)))
        print("最大三项:", sorted(values, reverse=True)[:3])
        """,
        data=repr(variant["values"]),
        size=repr(variant["size"]),
        shift=repr(variant["shift"]),
        nested=repr(variant["nested"]),
    )


def _dict_tools(variant):
    return render(
        """
        left = __LEFT__
        right = __RIGHT__
        merged = {**left, **right}
        inverted = {}
        for key, value in merged.items():
            inverted.setdefault(value, []).append(key)
        grouped = {}
        for key in merged:
            grouped.setdefault(key[0].upper(), []).append(key)
        print("合并:", merged)
        print("反转分组:", {value: sorted(keys) for value, keys in inverted.items()})
        print("首字母分组:", grouped)
        print("共同键:", sorted(set(left) & set(right)))
        print("仅左侧:", sorted(set(left) - set(right)))
        print("键值对数量:", len(merged))
        """,
        left=repr(variant["left"]),
        right=repr(variant["right"]),
    )


def _anagram(variant):
    return render(
        """
        from collections import defaultdict

        words = __WORDS__
        probe = __PROBE__
        groups = defaultdict(list)
        for word in words:
            key = "".join(sorted(word.lower().replace(" ", "")))
            groups[key].append(word)
        print("单词:", words)
        for index, group in enumerate(sorted(groups.values(), key=len, reverse=True), 1):
            if len(group) > 1:
                print(f"第 {index} 组: {' / '.join(group)}")
        target = "".join(sorted(probe.lower().replace(" ", "")))
        matches = [word for word in words if "".join(sorted(word.lower())) == target]
        print(f"与 {probe!r} 互为字母异位词: {matches or '无'}")
        print("不同字母组合:", len(groups))
        """,
        words=repr(variant["words"]),
        probe=repr(variant["probe"]),
    )


def _text_tools(variant):
    return render(
        """
        import re
        import textwrap
        import unicodedata

        text = __TEXT__
        width = __WIDTH__
        slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
        words = re.findall(r"[A-Za-z]+", text)
        initials = "".join(word[0].upper() for word in words)
        normalized = unicodedata.normalize("NFKC", text)
        print("原文:", text)
        print("URL 片段:", slug)
        print("单词数:", len(words), "首字母:", initials[:12])
        print("NFKC 长度:", len(normalized))
        print("自动换行:")
        for line in textwrap.wrap(text, width=width) or [""]:
            print("  " + line)
        print("居中标题:")
        print(textwrap.fill(text, width=width).center(width + 4, "*"))
        """,
        text=repr(variant["text"]),
        width=repr(variant["width"]),
    )


def _loan(variant):
    return render(
        """
        principal = __PRINCIPAL__
        annual_rate = __RATE__
        years = __YEARS__
        monthly_rate = annual_rate / 12
        months = years * 12
        if monthly_rate == 0:
            payment = principal / months
        else:
            factor = (1 + monthly_rate) ** months
            payment = principal * monthly_rate * factor / (factor - 1)
        balance = principal
        total_interest = 0.0
        first_year_principal = 0.0
        for month in range(1, months + 1):
            interest = balance * monthly_rate
            principal_part = payment - interest
            balance -= principal_part
            total_interest += interest
            if month <= 12:
                first_year_principal += principal_part
        print(f"贷款本金: {principal:,.2f}，年利率 {annual_rate:.2%}，期限 {years} 年")
        print(f"等额本息月供: {payment:,.2f}")
        print(f"总利息: {total_interest:,.2f}，还款总额: {payment * months:,.2f}")
        print(f"首年偿还本金: {first_year_principal:,.2f}")
        print(f"最后一期后剩余: {abs(balance):.2f}")
        simple = principal * annual_rate * years
        print(f"单利对照利息: {simple:,.2f}，差额: {total_interest - simple:,.2f}")
        """,
        principal=repr(variant["principal"]),
        rate=repr(variant["rate"]),
        years=repr(variant["years"]),
    )


SIMPLE_FAMILIES = [
    {
        "slug": "temperature-table",
        "title": "气温换算：{topic}",
        "desc": "把{topic}的摄氏温度换算为华氏与开尔文，输出整齐表格并找出最暖与最凉记录。",
        "tags": ["numbers", "formatting"],
        "build": _temperature,
        "variants": [
            {"slug": "cities", "topic": "城市天气", "readings": [("北京", 26.5), ("上海", 29.0), ("广州", 33.2), ("哈尔滨", 18.4)]},
            {"slug": "week", "topic": "一周气温", "readings": [("周一", 21.0), ("周二", 23.5), ("周三", 25.0), ("周四", 22.8), ("周五", 20.1)]},
            {"slug": "lab", "topic": "实验室温度", "readings": [("冷房", 4.0), ("常温", 22.0), ("培养箱", 37.0), ("烘箱", 65.0)]},
            {"slug": "travel", "topic": "旅行目的地", "readings": [("京都", 19.5), ("曼谷", 34.0), ("苏黎世", 12.2), ("里斯本", 24.6)]},
            {"slug": "ocean", "topic": "海水温度", "readings": [("表层", 27.4), ("十米", 25.8), ("五十米", 21.6), ("百米", 17.3)]},
            {"slug": "coldchain", "topic": "冷链记录", "readings": [("冷库A", -18.0), ("冷库B", -20.5), ("运输车", -16.8), ("分拣区", 3.5)]},
            {"slug": "cpu", "topic": "设备温度", "readings": [("空闲", 38.0), ("浏览", 44.5), ("编译", 71.2), ("压力测试", 82.0)]},
            {"slug": "season", "topic": "四季平均", "readings": [("春", 15.3), ("夏", 28.8), ("秋", 17.1), ("冬", 3.6)]},
            {"slug": "roast", "topic": "烘焙温度", "readings": [("预热", 200.0), ("面包", 190.0), ("曲奇", 175.0), ("冷却", 40.0)]},
            {"slug": "greenhouse", "topic": "温室分区", "readings": [("育苗区", 25.0), ("开花区", 23.5), ("结果区", 27.2), ("储藏区", 12.0)]},
        ],
    },
    {
        "slug": "cart-checkout",
        "title": "购物结算：{topic}",
        "desc": "遍历{topic}的商品清单，计算小计、优惠、税费与应付金额，并找出单价最低的商品。",
        "tags": ["numbers", "billing"],
        "build": _cart,
        "variants": [
            {"slug": "office", "topic": "办公采购", "items": [("键盘", 199.0, 2), ("鼠标", 89.0, 3), ("显示器", 1299.0, 1)], "coupon": 150.0, "tax": 0.13},
            {"slug": "coffee", "topic": "咖啡补货", "items": [("咖啡豆", 68.0, 4), ("滤纸", 15.5, 10), ("马克杯", 32.0, 2)], "coupon": 40.0, "tax": 0.06},
            {"slug": "books", "topic": "书店买单", "items": [("Python入门", 89.0, 1), ("算法图解", 69.0, 2), ("笔记本", 28.0, 3)], "coupon": 30.0, "tax": 0.09},
            {"slug": "grocery", "topic": "周末采购", "items": [("牛奶", 12.8, 2), ("面包", 9.9, 1), ("苹果", 5.6, 6), ("鸡蛋", 18.5, 1)], "coupon": 10.0, "tax": 0.05},
            {"slug": "sports", "topic": "运动装备", "items": [("跑鞋", 599.0, 1), ("水壶", 79.0, 2), ("运动袜", 29.0, 3)], "coupon": 100.0, "tax": 0.13},
            {"slug": "art", "topic": "画材清单", "items": [("水彩", 45.0, 2), ("画笔", 18.0, 5), ("画纸", 36.0, 3)], "coupon": 20.0, "tax": 0.03},
            {"slug": "kitchen", "topic": "厨房用品", "items": [("砧板", 58.0, 1), ("刀具", 168.0, 1), ("收纳盒", 24.0, 4)], "coupon": 50.0, "tax": 0.13},
            {"slug": "pet", "topic": "宠物用品", "items": [("猫粮", 128.0, 2), ("猫砂", 39.0, 3), ("玩具", 25.0, 2)], "coupon": 35.0, "tax": 0.06},
            {"slug": "camping", "topic": "露营装备", "items": [("帐篷", 899.0, 1), ("头灯", 89.0, 2), ("气罐", 35.0, 4)], "coupon": 120.0, "tax": 0.13},
            {"slug": "stationery", "topic": "文具采购", "items": [("文件夹", 8.5, 10), ("签字笔", 6.5, 20), ("便签", 4.0, 12)], "coupon": 15.0, "tax": 0.03},
        ],
    },
    {
        "slug": "recipe-scale",
        "title": "食谱缩放：{topic}",
        "desc": "按目标人数缩放{topic}的食材用量，输出原用量、新用量与单位，并保留两位小数。",
        "tags": ["numbers", "kitchen"],
        "build": _recipe,
        "variants": [
            {"slug": "pancake", "topic": "松饼配方", "base": 2, "target": 5, "ingredients": [("面粉", 120.0, "克"), ("牛奶", 200.0, "毫升"), ("鸡蛋", 2.0, "个"), ("糖", 15.0, "克")]},
            {"slug": "curry", "topic": "咖喱饭", "base": 4, "target": 6, "ingredients": [("米饭", 600.0, "克"), ("鸡肉", 400.0, "克"), ("咖喱块", 100.0, "克"), ("胡萝卜", 2.0, "根")]},
            {"slug": "soup", "topic": "蔬菜汤", "base": 3, "target": 8, "ingredients": [("番茄", 450.0, "克"), ("洋葱", 2.0, "个"), ("高汤", 900.0, "毫升"), ("盐", 6.0, "克")]},
            {"slug": "bread", "topic": "基础面包", "base": 1, "target": 3, "ingredients": [("高筋粉", 500.0, "克"), ("水", 320.0, "毫升"), ("酵母", 5.0, "克"), ("盐", 9.0, "克")]},
            {"slug": "salad", "topic": "夏日沙拉", "base": 2, "target": 7, "ingredients": [("生菜", 200.0, "克"), ("小番茄", 150.0, "克"), ("橄榄油", 30.0, "毫升"), ("柠檬", 1.0, "个")]},
            {"slug": "dumpling", "topic": "家庭饺子", "base": 4, "target": 10, "ingredients": [("面粉", 800.0, "克"), ("猪肉馅", 600.0, "克"), ("白菜", 500.0, "克"), ("姜", 20.0, "克")]},
            {"slug": "smoothie", "topic": "果昔配方", "base": 1, "target": 4, "ingredients": [("香蕉", 1.0, "根"), ("酸奶", 150.0, "克"), ("蓝莓", 80.0, "克"), ("蜂蜜", 10.0, "克")]},
            {"slug": "pasta", "topic": "意面酱", "base": 2, "target": 5, "ingredients": [("番茄", 500.0, "克"), ("牛肉末", 250.0, "克"), ("洋葱", 1.0, "个"), ("意面", 300.0, "克")]},
            {"slug": "cake", "topic": "戚风蛋糕", "base": 6, "target": 9, "ingredients": [("鸡蛋", 5.0, "个"), ("低筋粉", 90.0, "克"), ("牛奶", 60.0, "毫升"), ("玉米油", 50.0, "毫升")]},
            {"slug": "tea", "topic": "冷泡茶", "base": 1, "target": 6, "ingredients": [("茶叶", 8.0, "克"), ("冷水", 800.0, "毫升"), ("柠檬片", 3.0, "片"), ("冰块", 120.0, "克")]},
        ],
    },
    {
        "slug": "password-audit",
        "title": "密码体检：{topic}",
        "desc": "检查{topic}中每个密码的长度、字符类型与信息熵，并给出弱、中、强三级评级。",
        "tags": ["security", "strings"],
        "build": _password_audit,
        "variants": [
            {"slug": "personal", "topic": "个人账户", "accounts": [("邮箱", "sunny_day_2026"), ("论坛", "Q7!mz2#Lk"), ("旧站", "hello123")]},
            {"slug": "team", "topic": "团队账号", "accounts": [("运维", "Vp9$wQ2!rT6"), ("设计", "designlove"), ("财务", "Ledger#2026")]},
            {"slug": "school", "topic": "校园平台", "accounts": [("图书馆", "ReadMore99"), ("选课", "course2026"), ("邮箱", "S3cure!Mail")]},
            {"slug": "dev", "topic": "开发环境", "accounts": [("测试库", "test1234"), ("预发", "Stage_2026!x"), ("本地", "localdev")]},
            {"slug": "social", "topic": "社交应用", "accounts": [("相册", "Photo!2026"), ("聊天", "chat-chat-chat"), ("音乐", "Melody#88")]},
            {"slug": "bank", "topic": "金融应用", "accounts": [("支付", "P@y2026!Strong"), ("账单", "bills2026"), ("储蓄", "Save$Money9")]},
            {"slug": "shop", "topic": "购物网站", "accounts": [("主站", "Shop!Now2026"), ("会员", "member888"), ("优惠", "coupon!deal")]},
            {"slug": "cloud", "topic": "云服务", "accounts": [("控制台", "Cl0ud@Admin!"), ("存储", "bucket2026"), ("监控", "Metric#42")]},
            {"slug": "games", "topic": "游戏平台", "accounts": [("主账号", "PlayerOne!9"), ("小号", "guest"), ("社区", "Guild#2026")]},
            {"slug": "legacy", "topic": "历史账号", "accounts": [("论坛", "qwerty"), ("邮箱", "abc12345"), ("网盘", "OldPass!7")]},
        ],
    },
    {
        "slug": "time-format",
        "title": "时长拆分：{topic}",
        "desc": "把{topic}的秒数拆分为天、时、分、秒，统计总时长与平均值，并输出两位补零格式。",
        "tags": ["time", "formatting"],
        "build": _time_format,
        "variants": [
            {"slug": "tasks", "topic": "任务耗时", "samples": [("构建", 92), ("测试", 245), ("部署", 61), ("复盘", 480)]},
            {"slug": "media", "topic": "媒体片段", "samples": [("片头", 18), ("访谈", 1865), ("广告", 45), ("花絮", 312)]},
            {"slug": "exercise", "topic": "训练记录", "samples": [("热身", 600), ("跑步", 2700), ("拉伸", 480), ("放松", 300)]},
            {"slug": "travel", "topic": "行程用时", "samples": [("地铁", 1500), ("步行", 720), ("候车", 900), ("换乘", 240)]},
            {"slug": "support", "topic": "客服通话", "samples": [("咨询", 356), ("报障", 1280), ("回访", 190), ("升级", 2400)]},
            {"slug": "batch", "topic": "批处理", "samples": [("抽取", 48), ("转换", 3661), ("校验", 121), ("归档", 22)]},
            {"slug": "cook", "topic": "烹饪计时", "samples": [("预热", 300), ("炖煮", 5400), ("收汁", 600), ("静置", 900)]},
            {"slug": "space", "topic": "观测窗口", "samples": [("校准", 1800), ("曝光", 7200), ("下载", 450), ("分析", 10800)]},
            {"slug": "commute", "topic": "通勤记录", "samples": [("骑车", 1320), ("公交", 2100), ("步行", 600), ("等待", 420)]},
            {"slug": "game", "topic": "游戏回合", "samples": [("准备", 30), ("上半场", 1800), ("休息", 900), ("下半场", 1740)]},
        ],
    },
    {
        "slug": "leap-calendar",
        "title": "闰年日历：{topic}",
        "desc": "检查{topic}中的年份是否闰年，输出二月天数、指定日期星期，并打印一个月的日历。",
        "tags": ["datetime", "calendar"],
        "build": _calendar,
        "variants": [
            {"slug": "modern", "topic": "近现代年份", "years": [1900, 2000, 2024, 2026], "month": 11, "day": 25},
            {"slug": "future", "topic": "未来年份", "years": [2028, 2032, 2036, 2040], "month": 2, "day": 29},
            {"slug": "history", "topic": "历史年份", "years": [1600, 1700, 1800, 1896], "month": 6, "day": 15},
            {"slug": "century", "topic": "世纪交替", "years": [1999, 2000, 2001, 2100], "month": 1, "day": 1},
            {"slug": "school", "topic": "学年节点", "years": [2026, 2027, 2028, 2029], "month": 9, "day": 1},
            {"slug": "release", "topic": "发布计划", "years": [2025, 2026, 2027, 2028], "month": 3, "day": 18},
            {"slug": "festival", "topic": "节日日期", "years": [2026, 2028, 2030, 2032], "month": 10, "day": 1},
            {"slug": "orbit", "topic": "轨道周期", "years": [2024, 2028, 2032, 2036], "month": 7, "day": 20},
            {"slug": "archive", "topic": "档案年份", "years": [1984, 1992, 2004, 2016], "month": 12, "day": 31},
            {"slug": "planning", "topic": "长期规划", "years": [2030, 2040, 2050, 2060], "month": 4, "day": 9},
        ],
    },
    {
        "slug": "roman-numerals",
        "title": "罗马数字：{topic}",
        "desc": "在十进制与罗马数字之间互转{topic}的数值，覆盖减法记法并做回读校验。",
        "tags": ["numbers", "strings"],
        "build": _roman,
        "variants": [
            {"slug": "small", "topic": "小数练习", "numbers": [1, 4, 9, 14, 40]},
            {"slug": "dates", "topic": "年份编号", "numbers": [49, 99, 400, 900, 1666]},
            {"slug": "chapters", "topic": "章节编号", "numbers": [7, 18, 42, 73, 88]},
            {"slug": "scores", "topic": "得分记录", "numbers": [24, 58, 96, 144, 256]},
            {"slug": "pages", "topic": "页码区间", "numbers": [11, 33, 77, 123, 500]},
            {"slug": "kings", "topic": "君主序号", "numbers": [3, 8, 13, 21, 34]},
            {"slug": "monuments", "topic": "建筑年代", "numbers": [125, 476, 800, 1200, 1888]},
            {"slug": "routes", "topic": "路线里程", "numbers": [5, 50, 90, 400, 999]},
            {"slug": "volumes", "topic": "卷册编号", "numbers": [12, 60, 180, 365, 720]},
            {"slug": "checks", "topic": "边界检查", "numbers": [1, 9, 40, 90, 3999]},
        ],
    },
    {
        "slug": "base-convert",
        "title": "进制换算：{topic}",
        "desc": "把{topic}的十进制整数转换为二进制、八进制和十六进制，并演示位长、按位或与异或掩码。",
        "tags": ["numbers", "bitwise"],
        "build": _base_convert,
        "variants": [
            {"slug": "small", "topic": "小整数", "numbers": [7, 12, 25, 48], "mask": 15},
            {"slug": "bytes", "topic": "字节边界", "numbers": [127, 128, 255, 256], "mask": 255},
            {"slug": "colors", "topic": "颜色通道", "numbers": [255, 128, 64, 32], "mask": 255},
            {"slug": "permissions", "topic": "权限位", "numbers": [4, 2, 1, 7], "mask": 7},
            {"slug": "network", "topic": "网络掩码", "numbers": [192, 168, 10, 1], "mask": 255},
            {"slug": "sensors", "topic": "传感器读数", "numbers": [512, 1024, 2048, 4096], "mask": 1023},
            {"slug": "flags", "topic": "状态标志", "numbers": [1, 3, 7, 15, 31], "mask": 31},
            {"slug": "timestamps", "topic": "时间戳尾号", "numbers": [101, 202, 303, 404], "mask": 255},
            {"slug": "hash", "topic": "哈希片段", "numbers": [255, 4095, 65535, 1048575], "mask": 65535},
            {"slug": "mixed", "topic": "混合数值", "numbers": [9, 17, 33, 65, 129], "mask": 63},
        ],
    },
    {
        "slug": "dice-simulation",
        "title": "骰子模拟：{topic}",
        "desc": "用固定随机种子模拟{topic}的投掷，统计每个点数的次数、比例并绘制文本直方图。",
        "tags": ["random", "statistics"],
        "build": _dice,
        "variants": [
            {"slug": "d6-60", "topic": "六面骰六十次", "seed": 7, "sides": 6, "rolls": 60},
            {"slug": "d6-120", "topic": "六面骰一百二十次", "seed": 11, "sides": 6, "rolls": 120},
            {"slug": "d8-80", "topic": "八面骰八十次", "seed": 19, "sides": 8, "rolls": 80},
            {"slug": "d10-100", "topic": "十面骰一百次", "seed": 23, "sides": 10, "rolls": 100},
            {"slug": "d12-96", "topic": "十二面骰九十六次", "seed": 31, "sides": 12, "rolls": 96},
            {"slug": "d20-100", "topic": "二十面骰一百次", "seed": 41, "sides": 20, "rolls": 100},
            {"slug": "d4-40", "topic": "四面骰四十次", "seed": 53, "sides": 4, "rolls": 40},
            {"slug": "d6-600", "topic": "六面骰六百次", "seed": 67, "sides": 6, "rolls": 600},
            {"slug": "d10-50", "topic": "十面骰五十次", "seed": 79, "sides": 10, "rolls": 50},
            {"slug": "d20-200", "topic": "二十面骰二百次", "seed": 97, "sides": 20, "rolls": 200},
        ],
    },
    {
        "slug": "bmi-check",
        "title": "BMI 评估：{topic}",
        "desc": "根据{topic}的身高体重计算 BMI、健康分类与正常体重范围，并统计正常范围人数。",
        "tags": ["health", "numbers"],
        "build": _bmi,
        "variants": [
            {"slug": "class", "topic": "班级体检", "people": [("林夏", 1.68, 55.0), ("周远", 1.78, 72.5), ("陈一", 1.62, 49.0), ("苏禾", 1.72, 68.0)]},
            {"slug": "office", "topic": "办公室测量", "people": [("阿杰", 1.75, 80.0), ("小敏", 1.60, 48.0), ("老王", 1.70, 74.0), ("小周", 1.82, 85.0)]},
            {"slug": "runners", "topic": "跑团数据", "people": [("跑者A", 1.73, 61.0), ("跑者B", 1.66, 52.0), ("跑者C", 1.80, 70.0), ("跑者D", 1.58, 47.0)]},
            {"slug": "family", "topic": "家庭记录", "people": [("爸爸", 1.76, 78.0), ("妈妈", 1.63, 56.0), ("哥哥", 1.82, 75.0), ("妹妹", 1.55, 45.0)]},
            {"slug": "team", "topic": "项目组", "people": [("开发", 1.74, 66.0), ("设计", 1.68, 58.0), ("产品", 1.70, 72.0), ("测试", 1.65, 53.0)]},
            {"slug": "gym", "topic": "健身房", "people": [("会员A", 1.80, 88.0), ("会员B", 1.70, 62.0), ("会员C", 1.75, 77.0), ("会员D", 1.60, 50.0)]},
            {"slug": "school", "topic": "校队选拔", "people": [("选手A", 1.85, 82.0), ("选手B", 1.78, 74.0), ("选手C", 1.72, 65.0), ("选手D", 1.90, 92.0)]},
            {"slug": "clinic", "topic": "门诊登记", "people": [("患者A", 1.67, 54.0), ("患者B", 1.73, 81.0), ("患者C", 1.59, 61.0), ("患者D", 1.77, 70.0)]},
            {"slug": "yoga", "topic": "瑜伽班", "people": [("学员A", 1.62, 50.0), ("学员B", 1.70, 55.0), ("学员C", 1.65, 67.0), ("学员D", 1.58, 46.0)]},
            {"slug": "hikers", "topic": "徒步队", "people": [("山友A", 1.79, 76.0), ("山友B", 1.69, 59.0), ("山友C", 1.74, 73.0), ("山友D", 1.83, 86.0)]},
        ],
    },
    {
        "slug": "grade-report",
        "title": "成绩等级：{topic}",
        "desc": "把{topic}的百分制成绩转换为 A–F 等级与 GPA，统计平均分和通过率。",
        "tags": ["education", "formatting"],
        "build": _grades,
        "variants": [
            {"slug": "python", "topic": "Python 课程", "students": [("林夏", 94), ("周远", 81), ("陈一", 67), ("苏禾", 88), ("赵川", 59)], "pass_line": 60},
            {"slug": "math", "topic": "数学测验", "students": [("一班", 90), ("二班", 76), ("三班", 58), ("四班", 83)], "pass_line": 60},
            {"slug": "english", "topic": "英语考试", "students": [("Alice", 96), ("Bob", 72), ("Cara", 64), ("Dan", 49), ("Eve", 85)], "pass_line": 60},
            {"slug": "physics", "topic": "物理实验", "students": [("甲组", 78), ("乙组", 84), ("丙组", 91), ("丁组", 69)], "pass_line": 70},
            {"slug": "history", "topic": "历史论文", "students": [("张同学", 88), ("李同学", 92), ("王同学", 73), ("刘同学", 65)], "pass_line": 60},
            {"slug": "coding", "topic": "编程考核", "students": [("阿杰", 55), ("小敏", 97), ("老王", 72), ("小周", 89)], "pass_line": 75},
            {"slug": "design", "topic": "设计评审", "students": [("方案A", 82), ("方案B", 79), ("方案C", 93), ("方案D", 68)], "pass_line": 80},
            {"slug": "music", "topic": "音乐评级", "students": [("小林", 91), ("小周", 77), ("小陈", 63), ("小苏", 86)], "pass_line": 60},
            {"slug": "driving", "topic": "驾照模拟", "students": [("学员A", 92), ("学员B", 88), ("学员C", 58), ("学员D", 74)], "pass_line": 90},
            {"slug": "language", "topic": "语言测试", "students": [("Nina", 84), ("Omar", 67), ("Pia", 95), ("Quinn", 71)], "pass_line": 70},
        ],
    },
    {
        "slug": "prime-factor",
        "title": "质因数分解：{topic}",
        "desc": "对{topic}的整数做质因数分解，列出全部约数、约数个数与欧拉 φ 值。",
        "tags": ["math", "numbers"],
        "build": _primes,
        "variants": [
            {"slug": "composite", "topic": "合数样本", "numbers": [12, 36, 60, 84]},
            {"slug": "semiprime", "topic": "半素数", "numbers": [15, 21, 35, 77]},
            {"slug": "powers", "topic": "幂次数字", "numbers": [16, 27, 64, 125]},
            {"slug": "large", "topic": "较大整数", "numbers": [210, 360, 840, 1260]},
            {"slug": "primes", "topic": "素数检查", "numbers": [17, 29, 97, 101]},
            {"slug": "factorial", "topic": "阶乘片段", "numbers": [24, 120, 720, 5040]},
            {"slug": "calendar", "topic": "周期数字", "numbers": [28, 30, 31, 365]},
            {"slug": "binary", "topic": "二进制邻近", "numbers": [63, 64, 65, 127]},
            {"slug": "mixed", "topic": "混合测试", "numbers": [49, 81, 143, 169]},
            {"slug": "boundary", "topic": "边界数值", "numbers": [2, 4, 1, 997]},
        ],
    },
    {
        "slug": "list-workbench",
        "title": "列表工作台：{topic}",
        "desc": "对{topic}的数据进行分块、旋转、扁平化、去重保序与排序，集中练习列表操作。",
        "tags": ["lists", "algorithms"],
        "build": _list_tools,
        "variants": [
            {"slug": "one-ten", "topic": "连续整数", "values": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "size": 3, "shift": 2, "nested": [[1, 2], [3, 4], [5]]},
            {"slug": "scores", "topic": "成绩序列", "values": [88, 76, 92, 65, 88, 70, 95], "size": 2, "shift": 3, "nested": [[88, 76], [92], [65, 88, 70], [95]]},
            {"slug": "codes", "topic": "商品编号", "values": [104, 107, 111, 104, 120, 133], "size": 4, "shift": 1, "nested": [[104, 107], [111, 104], [120, 133]]},
            {"slug": "letters", "topic": "字母片段", "values": ["a", "b", "c", "d", "e", "f", "g"], "size": 3, "shift": 4, "nested": [["a", "b"], ["c", "d"], ["e", "f", "g"]]},
            {"slug": "temps", "topic": "温度序列", "values": [18, 21, 19, 24, 26, 23, 20, 22], "size": 3, "shift": 2, "nested": [[18, 21, 19], [24, 26], [23, 20, 22]]},
            {"slug": "prices", "topic": "价格清单", "values": [9, 15, 22, 9, 30, 45, 15], "size": 2, "shift": 5, "nested": [[9, 15], [22, 9, 30], [45, 15]]},
            {"slug": "bytes", "topic": "字节值", "values": [2, 4, 8, 16, 32, 64, 128], "size": 4, "shift": 3, "nested": [[2, 4], [8, 16], [32, 64, 128]]},
            {"slug": "ids", "topic": "用户编号", "values": [31, 42, 31, 57, 68, 42, 79], "size": 3, "shift": 1, "nested": [[31, 42], [31, 57, 68], [42, 79]]},
            {"slug": "steps", "topic": "步数记录", "values": [4200, 6800, 7500, 5100, 9200, 8600, 7000], "size": 2, "shift": 4, "nested": [[4200, 6800], [7500, 5100], [9200, 8600, 7000]]},
            {"slug": "mixed", "topic": "混合数值", "values": [7, 14, 21, 28, 35, 42, 49, 56], "size": 5, "shift": 6, "nested": [[7, 14], [21, 28], [35, 42, 49], [56]]},
        ],
    },
    {
        "slug": "dict-workbench",
        "title": "字典工作台：{topic}",
        "desc": "合并{topic}的两组字典，按值反转分组、按首字母归类，并比较共同键和独有键。",
        "tags": ["dicts", "collections"],
        "build": _dict_tools,
        "variants": [
            {"slug": "fruit", "topic": "水果库存", "left": {"apple": "red", "banana": "yellow", "cherry": "red"}, "right": {"date": "brown", "elderberry": "purple", "fig": "purple"}},
            {"slug": "scores", "topic": "科目成绩", "left": {"math": 92, "physics": 85, "art": 92}, "right": {"history": 78, "music": 85, "biology": 90}},
            {"slug": "cities", "topic": "城市国家", "left": {"Tokyo": "Japan", "Paris": "France", "Rome": "Italy"}, "right": {"Madrid": "Spain", "Berlin": "Germany", "Osaka": "Japan"}},
            {"slug": "tools", "topic": "工具分类", "left": {"hammer": "metal", "saw": "metal", "brush": "soft"}, "right": {"tape": "soft", "drill": "metal", "glue": "liquid"}},
            {"slug": "colors", "topic": "颜色分组", "left": {"rose": "red", "sky": "blue", "leaf": "green"}, "right": {"ocean": "blue", "sun": "yellow", "moss": "green"}},
            {"slug": "departments", "topic": "部门成员", "left": {"Alice": "eng", "Bob": "eng", "Cara": "design"}, "right": {"Dan": "ops", "Eve": "design", "Finn": "ops"}},
            {"slug": "books", "topic": "书籍类别", "left": {"Dune": "scifi", "Emma": "classic", "Neuromancer": "scifi"}, "right": {"Hamlet": "classic", "Solaris": "scifi", "Ulysses": "classic"}},
            {"slug": "sensors", "topic": "传感器位置", "left": {"t1": "room", "t2": "room", "h1": "hall"}, "right": {"t3": "lab", "h2": "hall", "p1": "porch"}},
            {"slug": "packages", "topic": "包裹状态", "left": {"A12": "sent", "A13": "sent", "B01": "hold"}, "right": {"B02": "packed", "C07": "sent", "C08": "hold"}},
            {"slug": "languages", "topic": "语言地区", "left": {"en": "Europe", "ja": "Asia", "es": "Europe"}, "right": {"zh": "Asia", "fr": "Europe", "ko": "Asia"}},
        ],
    },
    {
        "slug": "anagram-groups",
        "title": "字母异位词：{topic}",
        "desc": "把{topic}的单词按字母组合分组，找出互为异位词的词组，并校验指定的探测词。",
        "tags": ["strings", "collections"],
        "build": _anagram,
        "variants": [
            {"slug": "basic", "topic": "基础词组", "words": ["listen", "silent", "enlist", "stone", "tones", "notes", "cat"], "probe": "tinsel"},
            {"slug": "food", "topic": "食物名称", "words": ["stop", "pots", "tops", "spot", "meal", "male", "lame"], "probe": "post"},
            {"slug": "travel", "topic": "旅行词汇", "words": ["rail", "liar", "lair", "tram", "mart", "maps", "spam"], "probe": "arm"},
            {"slug": "school", "topic": "校园词汇", "words": ["study", "dusty", "notes", "stone", "tones", "read", "dear"], "probe": "dare"},
            {"slug": "nature", "topic": "自然词汇", "words": ["river", "liver", "elbow", "below", "bowel", "leaf", "flea"], "probe": "vile"},
            {"slug": "tech", "topic": "技术词汇", "words": ["code", "coed", "deco", "byte", "beta", "beat", "data"], "probe": "taco"},
            {"slug": "music", "topic": "音乐词汇", "words": ["note", "tone", "tune", "beat", "beta", "song", "snog"], "probe": "oven"},
            {"slug": "sports", "topic": "运动词汇", "words": ["race", "care", "acre", "team", "meat", "tame", "game"], "probe": "mate"},
            {"slug": "home", "topic": "家居词汇", "words": ["lamp", "palm", "sofa", "oafs", "chair", "cair", "table"], "probe": "bleat"},
            {"slug": "mixed", "topic": "混合词库", "words": ["silent", "listen", "stone", "notes", "tones", "dear", "read", "dare"], "probe": "tone"},
        ],
    },
    {
        "slug": "text-workbench",
        "title": "文本工作台：{topic}",
        "desc": "为{topic}生成 URL 片段、单词统计、首字母缩写与自动换行，并演示 Unicode NFKC 规范化。",
        "tags": ["strings", "text"],
        "build": _text_tools,
        "variants": [
            {"slug": "product", "topic": "产品介绍", "text": "Zzurvanaes publishes small Python programs and runs them safely in the browser", "width": 32},
            {"slug": "study", "topic": "学习笔记", "text": "Read one example each day and change the data before running it again", "width": 28},
            {"slug": "release", "topic": "发布说明", "text": "Version thirteen adds new fonts a redesigned signup page and five hundred examples", "width": 36},
            {"slug": "travel", "topic": "旅行记录", "text": "We walked through the old town at sunrise and found a quiet coffee shop", "width": 30},
            {"slug": "api", "topic": "接口文档", "text": "The public API returns JSON and every endpoint supports explicit error codes", "width": 34},
            {"slug": "recipe", "topic": "食谱步骤", "text": "Mix the flour with water then rest the dough before shaping and baking it", "width": 26},
            {"slug": "notice", "topic": "站点公告", "text": "Scheduled maintenance starts at midnight and should finish within one hour", "width": 32},
            {"slug": "course", "topic": "课程简介", "text": "This beginner course covers functions lists dictionaries files and small projects", "width": 30},
            {"slug": "accessibility", "topic": "可访问性说明", "text": "Every dialog traps focus and every icon button includes a clear label", "width": 28},
            {"slug": "unicode", "topic": "全角与兼容字符", "text": "Ｐｙｔｈｏｎ　ｔｅｘｔ　ｗｉｔｈ　ｆｕｌｌｗｉｄｔｈ ｃｈａｒａｃｔｅｒｓ", "width": 24},
        ],
    },
    {
        "slug": "loan-payment",
        "title": "贷款月供：{topic}",
        "desc": "用等额本息公式计算{topic}的月供、总利息、首年本金与单利差额，展示利率对成本的影响。",
        "tags": ["finance", "math"],
        "build": _loan,
        "variants": [
            {"slug": "home", "topic": "住房贷款", "principal": 800000.0, "rate": 0.041, "years": 30},
            {"slug": "car", "topic": "汽车贷款", "principal": 120000.0, "rate": 0.055, "years": 5},
            {"slug": "study", "topic": "教育贷款", "principal": 60000.0, "rate": 0.032, "years": 8},
            {"slug": "business", "topic": "经营贷款", "principal": 300000.0, "rate": 0.047, "years": 10},
            {"slug": "renovation", "topic": "装修贷款", "principal": 150000.0, "rate": 0.038, "years": 6},
            {"slug": "equipment", "topic": "设备分期", "principal": 45000.0, "rate": 0.06, "years": 3},
            {"slug": "solar", "topic": "光伏分期", "principal": 80000.0, "rate": 0.029, "years": 7},
            {"slug": "small", "topic": "小额信用", "principal": 20000.0, "rate": 0.072, "years": 2},
            {"slug": "farm", "topic": "农业贷款", "principal": 200000.0, "rate": 0.035, "years": 12},
            {"slug": "bridge", "topic": "短期周转", "principal": 50000.0, "rate": 0.045, "years": 1},
        ],
    },
]

SIMPLE_EXAMPLES_ROUND13 = build_examples(
    difficulty="beginner",
    prefix="lib-simple",
    start=171,
    families=SIMPLE_FAMILIES,
)
"""One hundred sixty-five additional intermediate examples for round 13.

The families move from single expressions to small programs: CSV/JSON
pipelines, dataclasses, named tuples, grouping, sliding windows, itertools,
context managers, validated classes, enums and an in-memory SQLite report.
Each family has eleven datasets and stays inside the standard library.
"""

from __future__ import annotations

from library_round12_common import build_examples, render


def _csv_report(variant):
    return render(
        """
        import csv
        import io
        from collections import defaultdict

        data = __DATA__
        rows = list(csv.DictReader(io.StringIO(data)))
        totals = defaultdict(float)
        counts = defaultdict(int)
        for row in rows:
            amount = float(row["amount"])
            totals[row["region"]] += amount
            counts[row["region"]] += 1
        print(f"{'地区':<8}{'订单':>5}{'金额':>12}{'均值':>10}")
        for region in sorted(totals, key=totals.get, reverse=True):
            print(f"{region:<8}{counts[region]:>5}{totals[region]:>12.2f}{totals[region] / counts[region]:>10.2f}")
        best = max(rows, key=lambda row: float(row["amount"]))
        print(f"最大订单: {best['order']} / {best['region']} / {float(best['amount']):.2f}")
        print(f"总计: {sum(totals.values()):.2f}，行数: {len(rows)}")
        """,
        data=repr(variant["csv"]),
    )


def _json_flatten(variant):
    return render(
        """
        import json

        payload = json.loads(__DATA__)

        def flatten(node, prefix=""):
            result = {}
            if isinstance(node, dict):
                for key, value in node.items():
                    path = f"{prefix}.{key}" if prefix else key
                    result.update(flatten(value, path))
            elif isinstance(node, list):
                for index, value in enumerate(node):
                    result.update(flatten(value, f"{prefix}[{index}]"))
            else:
                result[prefix] = node
            return result

        flat = flatten(payload)
        numeric = {key: value for key, value in flat.items() if isinstance(value, (int, float)) and not isinstance(value, bool)}
        deepest = max(flat, key=lambda key: key.count(".") + key.count("["))
        print("原始 JSON:")
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        print("叶子字段数:", len(flat))
        print("数值字段:", numeric)
        print("数值合计:", sum(numeric.values()))
        print("最深路径:", deepest)
        """,
        data=repr(variant["payload_json"]),
    )


def _dataclass_inventory(variant):
    return render(
        """
        from dataclasses import dataclass

        @dataclass
        class Product:
            name: str
            quantity: int
            price: float
            reorder: int

            @property
            def value(self):
                return self.quantity * self.price

            @property
            def status(self):
                return "补货" if self.quantity <= self.reorder else "充足"

            def sell(self, count):
                if count > self.quantity:
                    raise ValueError(f"{self.name} 库存不足")
                self.quantity -= count

        products = [Product(**row) for row in __DATA__]
        products.sort(key=lambda item: item.value, reverse=True)
        total = 0.0
        for product in products:
            total += product.value
            print(f"{product.name:<8} 数量={product.quantity:>3} 单价={product.price:>7.2f} 金额={product.value:>9.2f} {product.status}")
        print(f"库存总额: {total:.2f}")
        print("最贵单品:", max(products, key=lambda item: item.price).name)
        print("需要补货:", [item.name for item in products if item.status == "补货"])
        """,
        data=repr(variant["products"]),
    )


def _namedtuple_routes(variant):
    return render(
        """
        import math
        from collections import namedtuple

        Point = namedtuple("Point", "name x y")
        points = [Point(*row) for row in __DATA__]
        route = __ROUTE__

        def distance(left, right):
            return math.hypot(right.x - left.x, right.y - left.y)

        by_name = {point.name: point for point in points}
        total = 0.0
        for start, end in zip(route, route[1:]):
            leg = distance(by_name[start], by_name[end])
            total += leg
            print(f"{start:<6} -> {end:<6} {leg:>7.2f}")
        xs = [point.x for point in points]
        ys = [point.y for point in points]
        center_x = sum(xs) / len(xs)
        center_y = sum(ys) / len(ys)
        farthest = max(points, key=lambda point: math.hypot(point.x - center_x, point.y - center_y))
        print(f"总路程: {total:.2f}")
        print(f"中心: ({center_x:.2f}, {center_y:.2f})")
        print(f"最远点: {farthest.name} ({farthest.x}, {farthest.y})")
        """,
        data=repr(variant["points"]),
        route=repr(variant["route"]),
    )


def _group_records(variant):
    return render(
        """
        from collections import defaultdict

        records = __DATA__
        by_category = defaultdict(list)
        for region, category, amount in records:
            by_category[category].append(amount)
        summary = []
        for category, amounts in by_category.items():
            summary.append((category, len(amounts), sum(amounts), sum(amounts) / len(amounts)))
        summary.sort(key=lambda row: row[2], reverse=True)
        print(f"{'类别':<8}{'笔数':>5}{'总额':>10}{'均值':>9}")
        for category, count, total, average in summary:
            print(f"{category:<8}{count:>5}{total:>10.2f}{average:>9.2f}")
        top = summary[0]
        share = top[2] / sum(row[2] for row in summary)
        print(f"最大类别: {top[0]}，占比 {share:.1%}")
        best_region = max(records, key=lambda row: row[2])
        print("单笔最高地区:", best_region[0])
        """,
        data=repr(variant["records"]),
    )


def _deque_window(variant):
    return render(
        """
        from collections import deque

        values = __DATA__
        window = __WINDOW__
        queue = deque()
        running = 0.0
        print("窗口平均值与最大值:")
        for index, value in enumerate(values, 1):
            queue.append(value)
            running += value
            if len(queue) > window:
                running -= queue.popleft()
            if len(queue) == window:
                average = running / window
                print(f"第 {index:>2} 项: 均值={average:>7.2f} 最大={max(queue):>4} 窗口={list(queue)}")
        print("整体均值:", f"{sum(values) / len(values):.2f}")
        print("峰值位置:", values.index(max(values)) + 1)
        """,
        data=repr(variant["values"]),
        window=repr(variant["window"]),
    )


def _bisect_rank(variant):
    return render(
        """
        import bisect

        scores = sorted(__SCORES__)
        incoming = __INCOMING__
        print("当前成绩:", scores)
        for score in incoming:
            position = bisect.bisect_left(scores, score)
            scores.insert(position, score)
            rank = len(scores) - bisect.bisect_right(scores, score) + 1
            percentile = rank / len(scores)
            print(f"插入 {score:>3} 到位置 {position:>2}，当前排名 {rank:>2}/{len(scores)} ({percentile:.0%})")
        print("最终成绩:", scores)
        print("中位数:", scores[len(scores) // 2] if len(scores) % 2 else (scores[len(scores)//2 - 1] + scores[len(scores)//2]) / 2)
        print("及格人数:", sum(1 for value in scores if value >= __PASS__))
        """,
        scores=repr(variant["scores"]),
        incoming=repr(variant["incoming"]),
        **{"pass": repr(variant["pass_line"])},
    )


def _itertools_pairs(variant):
    return render(
        """
        from itertools import combinations

        items = __ITEMS__
        target = __TARGET__
        pairs = []
        for left, right in combinations(items, 2):
            if left + right == target:
                pairs.append((left, right))
        triples = []
        for group in combinations(items, 3):
            if sum(group) == target:
                triples.append(group)
        print("数据:", items)
        print(f"目标和: {target}")
        print("两数组合:", pairs or "无")
        print("三数组合:", triples or "无")
        print("两两组合总数:", len(list(combinations(items, 2))))
        print("全部组合数:", sum(1 for _ in combinations(items, len(items) // 2)))
        """,
        items=repr(variant["items"]),
        target=repr(variant["target"]),
    )


def _permutation_words(variant):
    return render(
        """
        from itertools import permutations

        letters = __LETTERS__
        dictionary = set(__WORDS__)
        found = set()
        checked = 0
        for size in range(3, len(letters) + 1):
            for group in permutations(letters, size):
                checked += 1
                word = "".join(group)
                if word in dictionary:
                    found.add(word)
        print("字母:", " ".join(letters))
        print("词典大小:", len(dictionary))
        print("检查排列数:", checked)
        print("找到单词:", sorted(found))
        print("命中率:", f"{len(found) / checked:.2%}")
        """,
        letters=repr(variant["letters"]),
        words=repr(variant["words"]),
    )


def _reduce_pipeline(variant):
    return render(
        """
        from functools import reduce

        values = __DATA__
        scale = __SCALE__
        offset = __OFFSET__
        operations = [
            ("平方", lambda number: number * number),
            ("加偏移", lambda number: number + offset),
            ("缩比", lambda number: round(number * scale, 2)),
        ]
        working = values[:]
        for label, operation in operations:
            working = list(map(operation, working))
            print(f"{label:<6}", working)
        total = reduce(lambda left, right: left + right, working, 0)
        product = reduce(lambda left, right: left * right % 1000003, values, 1)
        print("累加:", round(total, 2))
        print("累乘取模:", product)
        print("最大值:", max(working), "最小值:", min(working))
        print("偶数个数:", reduce(lambda count, value: count + (value % 2 == 0), working, 0))
        """,
        data=repr(variant["values"]),
        scale=repr(variant["scale"]),
        offset=repr(variant["offset"]),
    )


def _timer_context(variant):
    return render(
        """
        import time
        from contextlib import contextmanager

        @contextmanager
        def timed(label):
            start = time.perf_counter()
            yield
            elapsed = time.perf_counter() - start
            print(f"{label:<10} 用时 {elapsed * 1000:>7.2f} ms")

        data = list(range(__SIZE__))
        with timed("平方和"):
            total = sum(number * number for number in data)
        with timed("排序"):
            ordered = sorted(data, key=lambda number: (number * __FACTOR__) % 97)
        with timed("查找"):
            found = [number for number in ordered if number % 7 == 0][:20]
        print("平方和:", total)
        print("排序前五项:", ordered[:5])
        print("被 7 整除样本:", found)
        print("数据量:", len(data))
        """,
        size=repr(variant["size"]),
        factor=repr(variant["factor"]),
    )


def _validated_account(variant):
    return render(
        """
        class Account:
            def __init__(self, owner, balance=0.0):
                self.owner = owner
                self._balance = float(balance)
                self.history = []

            @property
            def balance(self):
                return self._balance

            def deposit(self, amount):
                if amount <= 0:
                    raise ValueError("存款金额必须为正")
                self._balance += amount
                self.history.append(("存入", amount))

            def withdraw(self, amount):
                if amount <= 0:
                    raise ValueError("取款金额必须为正")
                if amount > self._balance:
                    raise ValueError("余额不足")
                self._balance -= amount
                self.history.append(("取出", amount))

        account = Account(__OWNER__, __START__)
        operations = __OPS__
        for action, amount in operations:
            try:
                getattr(account, action)(amount)
                print(f"{action:<7} {amount:>8.2f} 余额={account.balance:>8.2f}")
            except ValueError as error:
                print(f"{action:<7} {amount:>8.2f} 拒绝: {error}")
        print("账户:", account.owner)
        print("最终余额:", f"{account.balance:.2f}")
        print("成功交易:", len(account.history))
        print("流水:", account.history)
        """,
        owner=repr(variant["owner"]),
        start=repr(variant["start"]),
        ops=repr(variant["operations"]),
    )


def _shape_poly(variant):
    return render(
        """
        import math

        class Shape:
            def area(self):
                raise NotImplementedError

            def perimeter(self):
                raise NotImplementedError

            def describe(self):
                return f"{self.name():<8} 面积={self.area():>8.2f} 周长={self.perimeter():>8.2f}"

            def name(self):
                return type(self).__name__

        class Circle(Shape):
            def __init__(self, radius):
                self.radius = radius

            def area(self):
                return math.pi * self.radius ** 2

            def perimeter(self):
                return 2 * math.pi * self.radius

        class Rectangle(Shape):
            def __init__(self, width, height):
                self.width = width
                self.height = height

            def area(self):
                return self.width * self.height

            def perimeter(self):
                return 2 * (self.width + self.height)

        class Triangle(Shape):
            def __init__(self, a, b, c):
                self.sides = (a, b, c)

            def area(self):
                a, b, c = self.sides
                semi = sum(self.sides) / 2
                return math.sqrt(semi * (semi - a) * (semi - b) * (semi - c))

            def perimeter(self):
                return sum(self.sides)

        shapes = []
        for kind, values in __DATA__:
            if kind == "circle":
                shapes.append(Circle(*values))
            elif kind == "rectangle":
                shapes.append(Rectangle(*values))
            else:
                shapes.append(Triangle(*values))
        for shape in sorted(shapes, key=lambda item: item.area(), reverse=True):
            print(shape.describe())
        total = sum(shape.area() for shape in shapes)
        print(f"总面积: {total:.2f}")
        print("最大形状:", max(shapes, key=lambda item: item.area()).name())
        """,
        data=repr(variant["shapes"]),
    )


def _enum_status(variant):
    return render(
        """
        from enum import Enum, auto

        class Status(Enum):
            PENDING = auto()
            PAID = auto()
            SHIPPED = auto()
            DONE = auto()
            CANCELLED = auto()

        TRANSITIONS = {
            "pay": (Status.PENDING, Status.PAID),
            "ship": (Status.PAID, Status.SHIPPED),
            "deliver": (Status.SHIPPED, Status.DONE),
            "cancel": (Status.PENDING, Status.CANCELLED),
        }

        status = Status.PENDING
        events = __EVENTS__
        print("初始状态:", status.name)
        for event in events:
            if event not in TRANSITIONS:
                print(f"未知事件: {event}")
                continue
            source, target = TRANSITIONS[event]
            if status is source:
                status = target
                print(f"{event:<8} 成功 -> {status.name}")
            else:
                print(f"{event:<8} 无效（当前 {status.name}，需要 {source.name}）")
        print("最终状态:", status.name)
        print("状态数:", len(Status))
        print("按名称查找:", Status.__members__.get(__LOOKUP__, "未找到"))
        """,
        events=repr(variant["events"]),
        lookup=repr(variant["lookup"]),
    )


def _sqlite_report(variant):
    return render(
        """
        import sqlite3

        rows = __DATA__
        connection = sqlite3.connect(":memory:")
        connection.execute(
            "CREATE TABLE sales (id INTEGER PRIMARY KEY, category TEXT, amount REAL, qty INTEGER)"
        )
        connection.executemany(
            "INSERT INTO sales (category, amount, qty) VALUES (?, ?, ?)",
            rows,
        )
        connection.commit()
        print("分类汇总:")
        query = '''
            SELECT category, COUNT(*) AS orders, SUM(amount) AS total,
                   SUM(qty) AS units, ROUND(AVG(amount), 2) AS average
            FROM sales
            GROUP BY category
            ORDER BY total DESC
        '''
        for category, orders, total, units, average in connection.execute(query):
            print(f"{category:<8} 订单={orders:>2} 总额={total:>9.2f} 件数={units:>3} 均值={average:>7.2f}")
        top = connection.execute(
            "SELECT category, amount FROM sales ORDER BY amount DESC LIMIT 1"
        ).fetchone()
        print("最大单笔:", top)
        print("总件数:", connection.execute("SELECT SUM(qty) FROM sales").fetchone()[0])
        print("不同类别:", connection.execute("SELECT COUNT(DISTINCT category) FROM sales").fetchone()[0])
        connection.close()
        """,
        data=repr(variant["rows"]),
    )


MEDIUM_FAMILIES = [
    {
        "slug": "csv-report",
        "title": "CSV 汇总：{topic}",
        "desc": "解析{topic}的 CSV 文本，按地区聚合订单金额与均值，并找出金额最高的一笔。",
        "tags": ["csv", "data"],
        "build": _csv_report,
        "variants": [
            {"slug": "north", "topic": "北区订单", "csv": "order,region,amount\nA101,北区,1280.50\nA102,北区,880.00\nA103,东区,560.25\nA104,东区,720.00\nA105,北区,199.99\n"},
            {"slug": "retail", "topic": "零售流水", "csv": "order,region,amount\nR01,门店,328.00\nR02,门店,419.50\nR03,线上,880.00\nR04,线上,1260.00\nR05,门店,95.00\n"},
            {"slug": "cafe", "topic": "咖啡销售", "csv": "order,region,amount\nC01,吧台,38.50\nC02,外带,52.00\nC03,外带,66.00\nC04,吧台,29.90\nC05,外带,41.00\n"},
            {"slug": "books", "topic": "书店日报", "csv": "order,region,amount\nB01,文学,89.00\nB02,技术,128.00\nB03,技术,69.00\nB04,童书,45.00\nB05,文学,32.00\n"},
            {"slug": "hardware", "topic": "五金出货", "csv": "order,region,amount\nH01,仓库,460.00\nH02,仓库,780.00\nH03,门店,220.00\nH04,门店,155.50\nH05,仓库,990.00\n"},
            {"slug": "fitness", "topic": "健身课程", "csv": "order,region,amount\nF01,线上,199.00\nF02,线下,299.00\nF03,线上,199.00\nF04,线下,450.00\nF05,线上,99.00\n"},
            {"slug": "garden", "topic": "园艺订单", "csv": "order,region,amount\nG01,北区,66.00\nG02,南区,88.00\nG03,南区,120.00\nG04,北区,45.00\nG05,西区,210.00\n"},
            {"slug": "music", "topic": "音乐课程", "csv": "order,region,amount\nM01,钢琴,480.00\nM02,吉他,320.00\nM03,钢琴,480.00\nM04,声乐,260.00\nM05,吉他,150.00\n"},
            {"slug": "travel", "topic": "旅行订单", "csv": "order,region,amount\nT01,亚洲,2200.00\nT02,欧洲,3600.00\nT03,亚洲,1800.00\nT04,国内,980.00\nT05,欧洲,2750.00\n"},
            {"slug": "farm", "topic": "农产品", "csv": "order,region,amount\nF01,蔬菜,120.00\nF02,水果,260.00\nF03,水果,180.00\nF04,谷物,95.00\nF05,蔬菜,150.00\n"},
            {"slug": "office", "topic": "办公采购", "csv": "order,region,amount\nO01,行政,1299.00\nO02,研发,899.00\nO03,研发,240.00\nO04,行政,180.00\nO05,市场,560.00\n"},
        ],
    },
    {
        "slug": "json-flatten",
        "title": "JSON 扁平化：{topic}",
        "desc": "递归展开{topic}的嵌套 JSON，收集叶子字段与数值合计，并找出最深的键路径。",
        "tags": ["json", "recursion"],
        "build": _json_flatten,
        "variants": [
            {"slug": "config", "topic": "应用配置", "payload_json": '{"app":{"name":"Zzurvanaes","port":8080,"debug":false},"limits":{"cpu":2,"memory":512},"tags":["python","web"]}'},
            {"slug": "order", "topic": "订单快照", "payload_json": '{"order":{"id":101,"total":268.4,"items":[{"sku":"A1","qty":2,"price":89.0},{"sku":"B2","qty":1,"price":90.4}]}}'},
            {"slug": "weather", "topic": "天气数据", "payload_json": '{"city":"Hangzhou","forecast":{"today":{"high":26,"low":18},"tomorrow":{"high":24,"low":17}},"humidity":63}'},
            {"slug": "profile", "topic": "用户资料", "payload_json": '{"user":{"name":"Luna","age":29,"roles":["editor","reader"],"prefs":{"theme":"dark","fontSize":14}}}'},
            {"slug": "metrics", "topic": "监控指标", "payload_json": '{"service":"api","cpu":{"user":12.5,"system":4.2},"memory":{"used":256,"free":768},"requests":1820}'},
            {"slug": "invoice", "topic": "发票结构", "payload_json": '{"invoice":{"number":"INV-7","tax":13,"lines":[{"name":"设计", "amount":800},{"name":"开发","amount":2400}]}}'},
            {"slug": "game", "topic": "游戏存档", "payload_json": '{"player":{"name":"Ari","level":12,"stats":{"hp":120,"mp":45},"inventory":["sword","potion"]}}'},
            {"slug": "school", "topic": "课程记录", "payload_json": '{"course":"Python","students":[{"name":"A","score":92},{"name":"B","score":85}],"teacher":{"name":"Chen","hours":36}}'},
            {"slug": "sensor", "topic": "传感器包", "payload_json": '{"device":"T-1","readings":[{"t":21.5},{"t":22.0},{"t":21.8}],"battery":{"level":87,"volts":3.9}}'},
            {"slug": "catalog", "topic": "商品目录", "payload_json": '{"store":"Zz","products":[{"id":1,"price":19.9,"stock":12},{"id":2,"price":29.9,"stock":5}],"currency":"CNY"}'},
            {"slug": "nested", "topic": "深层嵌套", "payload_json": '{"a":{"b":{"c":{"d":{"value":42}}}},"list":[1,2,{"deep":true}]}'},
        ],
    },
    {
        "slug": "dataclass-inventory",
        "title": "数据类库存：{topic}",
        "desc": "用 dataclass 建模{topic}的商品库存，计算金额、判断补货状态，并按价值排序。",
        "tags": ["dataclass", "oop"],
        "build": _dataclass_inventory,
        "variants": [
            {"slug": "devices", "topic": "电脑外设", "products": [{"name": "键盘", "quantity": 12, "price": 199.0, "reorder": 10}, {"name": "鼠标", "quantity": 30, "price": 89.0, "reorder": 12}, {"name": "显示器", "quantity": 5, "price": 1299.0, "reorder": 6}]},
            {"slug": "coffee", "topic": "咖啡吧台", "products": [{"name": "咖啡豆", "quantity": 7, "price": 68.0, "reorder": 8}, {"name": "牛奶", "quantity": 12, "price": 12.5, "reorder": 10}, {"name": "糖浆", "quantity": 3, "price": 45.0, "reorder": 4}]},
            {"slug": "books", "topic": "书店库存", "products": [{"name": "Python入门", "quantity": 8, "price": 89.0, "reorder": 5}, {"name": "算法图解", "quantity": 3, "price": 69.0, "reorder": 4}, {"name": "代码大全", "quantity": 2, "price": 128.0, "reorder": 3}]},
            {"slug": "hardware", "topic": "五金仓库", "products": [{"name": "螺栓", "quantity": 500, "price": 0.2, "reorder": 100}, {"name": "螺母", "quantity": 420, "price": 0.15, "reorder": 120}, {"name": "垫片", "quantity": 90, "price": 0.08, "reorder": 100}]},
            {"slug": "fruit", "topic": "水果货架", "products": [{"name": "苹果", "quantity": 50, "price": 3.5, "reorder": 20}, {"name": "香蕉", "quantity": 8, "price": 2.8, "reorder": 15}, {"name": "葡萄", "quantity": 6, "price": 12.0, "reorder": 8}]},
            {"slug": "stationery", "topic": "文具抽屉", "products": [{"name": "签字笔", "quantity": 30, "price": 6.5, "reorder": 20}, {"name": "便签", "quantity": 12, "price": 4.0, "reorder": 15}, {"name": "文件夹", "quantity": 18, "price": 8.5, "reorder": 10}]},
            {"slug": "kitchen", "topic": "厨房用品", "products": [{"name": "砧板", "quantity": 4, "price": 58.0, "reorder": 2}, {"name": "刀具", "quantity": 2, "price": 168.0, "reorder": 2}, {"name": "收纳盒", "quantity": 10, "price": 24.0, "reorder": 6}]},
            {"slug": "sports", "topic": "运动商店", "products": [{"name": "跑鞋", "quantity": 6, "price": 599.0, "reorder": 4}, {"name": "水壶", "quantity": 15, "price": 79.0, "reorder": 10}, {"name": "运动袜", "quantity": 25, "price": 29.0, "reorder": 12}]},
            {"slug": "art", "topic": "画材库存", "products": [{"name": "水彩", "quantity": 9, "price": 45.0, "reorder": 6}, {"name": "画笔", "quantity": 20, "price": 18.0, "reorder": 15}, {"name": "画纸", "quantity": 7, "price": 36.0, "reorder": 8}]},
            {"slug": "pet", "topic": "宠物用品", "products": [{"name": "猫粮", "quantity": 14, "price": 128.0, "reorder": 8}, {"name": "猫砂", "quantity": 5, "price": 39.0, "reorder": 10}, {"name": "玩具", "quantity": 11, "price": 25.0, "reorder": 6}]},
            {"slug": "garden", "topic": "园艺物资", "products": [{"name": "花盆", "quantity": 16, "price": 22.0, "reorder": 10}, {"name": "营养土", "quantity": 4, "price": 48.0, "reorder": 6}, {"name": "铲子", "quantity": 7, "price": 35.0, "reorder": 5}]},
        ],
    },
    {
        "slug": "namedtuple-route",
        "title": "坐标路线：{topic}",
        "desc": "用 namedtuple 表示{topic}的坐标点，计算相邻路段距离、路线总长与离中心最远的点。",
        "tags": ["namedtuple", "geometry"],
        "build": _namedtuple_routes,
        "variants": [
            {"slug": "campus", "topic": "校园巡游", "points": [("北门", 0, 0), ("图书馆", 120, 80), ("食堂", 200, 30), ("体育馆", 260, 140)], "route": ["北门", "图书馆", "食堂", "体育馆", "北门"]},
            {"slug": "park", "topic": "公园步道", "points": [("入口", 0, 0), ("湖心", 150, 60), ("花坛", 90, 180), ("出口", 220, 200)], "route": ["入口", "湖心", "花坛", "出口"]},
            {"slug": "city", "topic": "城市配送", "points": [("仓库", 10, 10), ("门店A", 70, 45), ("门店B", 120, 90), ("门店C", 55, 130)], "route": ["仓库", "门店A", "门店B", "门店C", "仓库"]},
            {"slug": "museum", "topic": "展馆导览", "points": [("大厅", 0, 0), ("一号厅", 40, 20), ("二号厅", 80, 15), ("临展厅", 60, 60)], "route": ["大厅", "一号厅", "二号厅", "临展厅", "大厅"]},
            {"slug": "hike", "topic": "徒步营地", "points": [("停车场", 0, 0), ("溪谷", 300, 120), ("营地", 520, 260), ("山顶", 610, 380)], "route": ["停车场", "溪谷", "营地", "山顶"]},
            {"slug": "drone", "topic": "无人机航点", "points": [("起点", 5, 5), ("航点1", 80, 20), ("航点2", 95, 110), ("航点3", 25, 85)], "route": ["起点", "航点1", "航点2", "航点3", "起点"]},
            {"slug": "farm", "topic": "农场巡田", "points": [("农舍", 0, 0), ("东田", 200, 40), ("北田", 120, 180), ("水塘", 60, 100)], "route": ["农舍", "东田", "北田", "水塘", "农舍"]},
            {"slug": "arena", "topic": "场馆巡检", "points": [("控制室", 0, 0), ("看台A", 60, 30), ("看台B", 60, -30), ("场地", 120, 0)], "route": ["控制室", "看台A", "场地", "看台B", "控制室"]},
            {"slug": "island", "topic": "海岛环线", "points": [("码头", 0, 0), ("沙滩", 90, 40), ("灯塔", 140, 100), ("渔村", 50, 110)], "route": ["码头", "沙滩", "灯塔", "渔村", "码头"]},
            {"slug": "rail", "topic": "铁路站点", "points": [("总站", 0, 0), ("东站", 150, 20), ("南站", 90, -100), ("北站", -40, 120)], "route": ["总站", "东站", "南站", "北站", "总站"]},
            {"slug": "gallery", "topic": "画廊动线", "points": [("入口", 0, 0), ("A厅", 30, 0), ("B厅", 30, 50), ("C厅", 80, 50), ("出口", 110, 20)], "route": ["入口", "A厅", "B厅", "C厅", "出口"]},
        ],
    },
    {
        "slug": "group-records",
        "title": "分组统计：{topic}",
        "desc": "按类别聚合{topic}的记录，计算笔数、总额与均值，并找出占比最高的类别。",
        "tags": ["collections", "aggregation"],
        "build": _group_records,
        "variants": [
            {"slug": "sales", "topic": "区域销售", "records": [("北区", "硬件", 1280.0), ("东区", "软件", 860.0), ("北区", "软件", 540.0), ("南区", "服务", 720.0), ("东区", "硬件", 990.0)]},
            {"slug": "courses", "topic": "课程报名", "records": [("线上", "Python", 320.0), ("线下", "Python", 880.0), ("线上", "设计", 260.0), ("线下", "算法", 960.0), ("线上", "算法", 410.0)]},
            {"slug": "expenses", "topic": "家庭开支", "records": [("一月", "餐饮", 1200.0), ("一月", "交通", 300.0), ("二月", "餐饮", 980.0), ("二月", "娱乐", 450.0), ("二月", "交通", 280.0)]},
            {"slug": "support", "topic": "客服工单", "records": [("邮件", "退款", 120.0), ("聊天", "咨询", 30.0), ("电话", "投诉", 200.0), ("邮件", "咨询", 45.0), ("聊天", "退款", 90.0)]},
            {"slug": "fitness", "topic": "运动记录", "records": [("周一", "跑步", 5.2), ("周三", "力量", 45.0), ("周五", "跑步", 6.8), ("周六", "游泳", 1.5), ("周日", "跑步", 10.0)]},
            {"slug": "donations", "topic": "捐赠记录", "records": [("社区", "教育", 5000.0), ("企业", "医疗", 12000.0), ("社区", "环保", 3200.0), ("个人", "教育", 800.0), ("企业", "教育", 6000.0)]},
            {"slug": "traffic", "topic": "站点流量", "records": [("搜索", "首页", 1200.0), ("直接", "首页", 800.0), ("搜索", "文档", 450.0), ("社交", "首页", 950.0), ("直接", "文档", 300.0)]},
            {"slug": "inventory", "topic": "仓库出库", "records": [("A区", "电子", 42.0), ("B区", "办公", 18.0), ("A区", "办公", 26.0), ("C区", "电子", 55.0), ("B区", "电子", 31.0)]},
            {"slug": "energy", "topic": "能耗统计", "records": [("办公楼", "电", 860.0), ("厂房", "电", 2300.0), ("办公楼", "水", 120.0), ("厂房", "水", 280.0), ("仓库", "电", 430.0)]},
            {"slug": "games", "topic": "比赛积分", "records": [("红队", "小组赛", 9.0), ("蓝队", "小组赛", 7.0), ("红队", "淘汰赛", 4.0), ("蓝队", "淘汰赛", 6.0), ("红队", "决赛", 3.0)]},
            {"slug": "books", "topic": "借阅统计", "records": [("文学", "小说", 38.0), ("技术", "编程", 52.0), ("文学", "诗歌", 12.0), ("童书", "绘本", 44.0), ("技术", "数学", 20.0)]},
        ],
    },
    {
        "slug": "deque-window",
        "title": "滑动窗口：{topic}",
        "desc": "用 deque 维护{topic}的固定长度窗口，逐步输出窗口均值、最大值与当前内容。",
        "tags": ["deque", "windows"],
        "build": _deque_window,
        "variants": [
            {"slug": "temps", "topic": "温度序列", "values": [18, 21, 19, 24, 26, 23, 20, 22, 25, 27], "window": 3},
            {"slug": "prices", "topic": "股票收盘", "values": [102.5, 103.1, 101.8, 104.2, 105.0, 103.7, 106.3], "window": 3},
            {"slug": "steps", "topic": "每日步数", "values": [4200, 6800, 7500, 5100, 9200, 8600, 7000, 6400], "window": 4},
            {"slug": "latency", "topic": "接口延迟", "values": [120, 135, 128, 180, 95, 210, 160, 140], "window": 3},
            {"slug": "sales", "topic": "周销售额", "values": [1200, 980, 1340, 1500, 870, 1620, 1400], "window": 2},
            {"slug": "cpu", "topic": "CPU 占用", "values": [23, 28, 35, 42, 38, 55, 48, 40, 32], "window": 4},
            {"slug": "rain", "topic": "降雨量", "values": [0, 2.5, 8.1, 0, 4.4, 12.0, 3.2, 0, 0], "window": 3},
            {"slug": "visitors", "topic": "访客人数", "values": [120, 180, 210, 260, 300, 280, 240, 220], "window": 5},
            {"slug": "heart", "topic": "心率区间", "values": [72, 78, 85, 92, 88, 76, 70, 74], "window": 3},
            {"slug": "power", "topic": "功率读数", "values": [520, 610, 580, 640, 700, 690, 650], "window": 4},
            {"slug": "scores", "topic": "连续得分", "values": [3, 7, 2, 9, 11, 4, 8, 6, 10], "window": 3},
        ],
    },
    {
        "slug": "bisect-rank",
        "title": "二分插入：{topic}",
        "desc": "使用 bisect 维护{topic}的有序成绩，逐个插入新分数并报告位置、排名和百分位。",
        "tags": ["bisect", "sorting"],
        "build": _bisect_rank,
        "variants": [
            {"slug": "class", "topic": "班级成绩", "scores": [92, 88, 76, 95, 84, 67], "incoming": [90, 73, 99, 81], "pass_line": 60},
            {"slug": "quiz", "topic": "随堂测验", "scores": [15, 18, 12, 20, 16, 14], "incoming": [17, 19, 13], "pass_line": 15},
            {"slug": "sports", "topic": "体测成绩", "scores": [78, 82, 69, 91, 74], "incoming": [85, 88, 70, 95], "pass_line": 70},
            {"slug": "levels", "topic": "等级分数", "scores": [100, 95, 88, 76, 64, 52], "incoming": [81, 60, 97], "pass_line": 60},
            {"slug": "teams", "topic": "团队积分", "scores": [77, 84, 69, 58, 90], "incoming": [80, 72, 66], "pass_line": 65},
            {"slug": "tests", "topic": "单元测试", "scores": [11, 15, 9, 18, 14, 20], "incoming": [12, 16, 19, 8], "pass_line": 14},
            {"slug": "ratings", "topic": "用户评分", "scores": [74, 81, 66, 92, 88], "incoming": [79, 85, 63], "pass_line": 70},
            {"slug": "speech", "topic": "演讲评分", "scores": [86, 91, 79, 84, 72], "incoming": [88, 94, 76], "pass_line": 80},
            {"slug": "reading", "topic": "阅读数量", "scores": [12, 18, 25, 8, 30, 21], "incoming": [16, 27, 22], "pass_line": 15},
            {"slug": "code", "topic": "代码评审", "scores": [90, 75, 82, 68, 95], "incoming": [85, 78, 92, 60], "pass_line": 70},
            {"slug": "overall", "topic": "综合成绩", "scores": [83, 77, 91, 64, 88, 72], "incoming": [86, 79, 93], "pass_line": 70},
        ],
    },
    {
        "slug": "itertools-pairs",
        "title": "组合求和：{topic}",
        "desc": "用 itertools.combinations 枚举{topic}中的两数、三数组合，筛选出和等于目标的组合。",
        "tags": ["itertools", "combinatorics"],
        "build": _itertools_pairs,
        "variants": [
            {"slug": "target-10", "topic": "目标十", "items": [1, 2, 3, 4, 5, 6, 7, 8, 9], "target": 10},
            {"slug": "target-12", "topic": "目标十二", "items": [2, 3, 4, 5, 6, 7, 8, 9, 10], "target": 12},
            {"slug": "target-15", "topic": "目标十五", "items": [1, 4, 5, 6, 9, 10, 11], "target": 15},
            {"slug": "target-20", "topic": "目标二十", "items": [3, 5, 7, 8, 12, 13, 15], "target": 20},
            {"slug": "target-24", "topic": "目标二十四", "items": [6, 7, 8, 9, 10, 11, 12, 13], "target": 24},
            {"slug": "target-30", "topic": "目标三十", "items": [5, 10, 12, 15, 18, 20, 25], "target": 30},
            {"slug": "target-7", "topic": "目标七", "items": [1, 2, 3, 4, 5, 6], "target": 7},
            {"slug": "target-18", "topic": "目标十八", "items": [2, 4, 6, 8, 10, 12, 14], "target": 18},
            {"slug": "target-25", "topic": "目标二十五", "items": [4, 6, 9, 11, 14, 16, 20], "target": 25},
            {"slug": "target-40", "topic": "目标四十", "items": [8, 12, 15, 18, 22, 25, 28], "target": 40},
            {"slug": "target-50", "topic": "目标五十", "items": [10, 15, 20, 25, 30, 35, 40], "target": 50},
        ],
    },
    {
        "slug": "permutation-words",
        "title": "排列拼词：{topic}",
        "desc": "用 permutations 枚举{topic}字母的全部排列，在给定词典中查找能够拼出的单词。",
        "tags": ["itertools", "strings"],
        "build": _permutation_words,
        "variants": [
            {"slug": "listen", "topic": "单词 listen", "letters": ["l", "i", "s", "t", "e", "n"], "words": ["sit", "tin", "list", "listen", "silent", "net", "ten", "line"]},
            {"slug": "python", "topic": "单词 python", "letters": ["p", "y", "t", "h", "o", "n"], "words": ["top", "hot", "pot", "python", "ton", "hop", "thy", "photo"]},
            {"slug": "code", "topic": "单词 code", "letters": ["c", "o", "d", "e"], "words": ["cod", "code", "doe", "ode", "eco", "ced"]},
            {"slug": "star", "topic": "单词 star", "letters": ["s", "t", "a", "r"], "words": ["art", "rat", "tar", "star", "sat", "as", "arts"]},
            {"slug": "stone", "topic": "单词 stone", "letters": ["s", "t", "o", "n", "e"], "words": ["one", "ton", "note", "stone", "tones", "nest", "sent", "nose"]},
            {"slug": "notes", "topic": "单词 notes", "letters": ["n", "o", "t", "e", "s"], "words": ["note", "notes", "stone", "tones", "sent", "one", "ten", "toes"]},
            {"slug": "reader", "topic": "单词 reader", "letters": ["r", "e", "a", "d", "e", "r"], "words": ["read", "dear", "dare", "reader", "red", "ear", "are", "rear"]},
            {"slug": "wave", "topic": "单词 wave", "letters": ["w", "a", "v", "e"], "words": ["wave", "ave", "wav", "weave", "awe", "ewe"]},
            {"slug": "light", "topic": "单词 light", "letters": ["l", "i", "g", "h", "t"], "words": ["hit", "lit", "light", "gilt", "till", "hill", "high", "it"]},
            {"slug": "plant", "topic": "单词 plant", "letters": ["p", "l", "a", "n", "t"], "words": ["plan", "plant", "ant", "tan", "lap", "nap", "pant", "tal"]},
            {"slug": "stream", "topic": "单词 stream", "letters": ["s", "t", "r", "e", "a", "m"], "words": ["ram", "arm", "team", "steam", "stream", "master", "rate", "meat"]},
        ],
    },
    {
        "slug": "reduce-pipeline",
        "title": "归约流水线：{topic}",
        "desc": "用 functools.reduce 对{topic}的数值执行累加、累乘取模与条件计数，并串联 map 变换。",
        "tags": ["functools", "functional"],
        "build": _reduce_pipeline,
        "variants": [
            {"slug": "one-ten", "topic": "连续整数", "values": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "scale": 0.5, "offset": 1.0},
            {"slug": "scores", "topic": "成绩序列", "values": [88, 76, 92, 65, 88, 70, 95], "scale": 1.2, "offset": 2.0},
            {"slug": "temps", "topic": "温度读数", "values": [18, 21, 19, 24, 26, 23, 20], "scale": 0.8, "offset": 5.0},
            {"slug": "sales", "topic": "销售数量", "values": [12, 18, 9, 22, 15, 30, 11], "scale": 1.5, "offset": 0.0},
            {"slug": "steps", "topic": "步数千位", "values": [4.2, 6.8, 7.5, 5.1, 9.2], "scale": 1000.0, "offset": 500.0},
            {"slug": "prices", "topic": "商品价格", "values": [19.9, 29.9, 9.9, 49.0, 15.5], "scale": 0.9, "offset": 1.0},
            {"slug": "latency", "topic": "延迟样本", "values": [120, 135, 128, 180, 95, 210], "scale": 0.01, "offset": 0.0},
            {"slug": "rain", "topic": "降雨毫米", "values": [0, 2.5, 8.1, 0, 4.4, 12.0], "scale": 10.0, "offset": 0.0},
            {"slug": "visitors", "topic": "访客数量", "values": [120, 180, 210, 260, 300], "scale": 0.5, "offset": 10.0},
            {"slug": "power", "topic": "功率瓦数", "values": [520, 610, 580, 640, 700], "scale": 0.001, "offset": 0.5},
            {"slug": "ratings", "topic": "评分数据", "values": [4.5, 3.8, 4.9, 4.1, 3.5, 4.7], "scale": 2.0, "offset": 0.0},
        ],
    },
    {
        "slug": "timer-context",
        "title": "计时上下文：{topic}",
        "desc": "编写 contextmanager 为{topic}的三段计算计时，并用映射、排序与筛选处理生成的数据。",
        "tags": ["contextmanager", "time"],
        "build": _timer_context,
        "variants": [
            {"slug": "small", "topic": "小数据集", "size": 1000, "factor": 37},
            {"slug": "medium", "topic": "中数据集", "size": 5000, "factor": 53},
            {"slug": "large", "topic": "大数据集", "size": 10000, "factor": 71},
            {"slug": "odd", "topic": "奇数序列", "size": 2500, "factor": 97},
            {"slug": "powers", "topic": "幂次序列", "size": 3000, "factor": 17},
            {"slug": "sparse", "topic": "稀疏数据", "size": 8000, "factor": 101},
            {"slug": "reverse", "topic": "倒序生成", "size": 4200, "factor": 29},
            {"slug": "prime", "topic": "素数规模", "size": 12000, "factor": 43},
            {"slug": "micro", "topic": "微基准", "size": 500, "factor": 13},
            {"slug": "wide", "topic": "宽范围", "size": 20000, "factor": 89},
            {"slug": "repeat", "topic": "重复样本", "size": 7500, "factor": 61},
        ],
    },
    {
        "slug": "validated-account",
        "title": "校验账户：{topic}",
        "desc": "实现带属性校验的账户类，处理{topic}的存款、取款与余额不足，并记录成功流水。",
        "tags": ["oop", "validation"],
        "build": _validated_account,
        "variants": [
            {"slug": "daily", "topic": "日常账户", "owner": "Luna", "start": 500.0, "operations": [("deposit", 200.0), ("withdraw", 150.0), ("withdraw", 700.0), ("deposit", 50.0)]},
            {"slug": "savings", "topic": "储蓄账户", "owner": "林夏", "start": 2000.0, "operations": [("withdraw", 500.0), ("deposit", 1000.0), ("withdraw", 3000.0)]},
            {"slug": "student", "topic": "学生账户", "owner": "周远", "start": 120.0, "operations": [("deposit", 80.0), ("withdraw", 50.0), ("withdraw", 200.0), ("deposit", 20.0)]},
            {"slug": "business", "topic": "对公账户", "owner": "远山设计", "start": 15000.0, "operations": [("withdraw", 3200.0), ("deposit", 8000.0), ("withdraw", 12000.0)]},
            {"slug": "travel", "topic": "旅行钱包", "owner": "苏禾", "start": 300.0, "operations": [("withdraw", 120.0), ("withdraw", 100.0), ("deposit", 60.0)]},
            {"slug": "invalid", "topic": "异常测试", "owner": "陈一", "start": 50.0, "operations": [("deposit", -10.0), ("withdraw", 0.0), ("withdraw", 60.0), ("deposit", 30.0)]},
            {"slug": "family", "topic": "家庭账户", "owner": "赵家", "start": 8000.0, "operations": [("withdraw", 1500.0), ("deposit", 2000.0), ("withdraw", 9500.0)]},
            {"slug": "startup", "topic": "创业资金", "owner": "Nova", "start": 50000.0, "operations": [("deposit", 12000.0), ("withdraw", 18000.0), ("withdraw", 50000.0)]},
            {"slug": "kids", "topic": "零花钱", "owner": "小满", "start": 80.0, "operations": [("deposit", 20.0), ("withdraw", 35.0), ("withdraw", 80.0)]},
            {"slug": "club", "topic": "社团经费", "owner": "摄影社", "start": 1200.0, "operations": [("withdraw", 300.0), ("deposit", 500.0), ("withdraw", 200.0), ("withdraw", 1400.0)]},
            {"slug": "freelance", "topic": "自由职业", "owner": "Mira", "start": 650.0, "operations": [("deposit", 900.0), ("withdraw", 400.0), ("withdraw", 1250.0)]},
        ],
    },
    {
        "slug": "shape-polymorphism",
        "title": "图形多态：{topic}",
        "desc": "用基类与子类实现{topic}中圆、矩形、三角形的面积与周长，并按面积降序展示。",
        "tags": ["oop", "geometry"],
        "build": _shape_poly,
        "variants": [
            {"slug": "basic", "topic": "基础图形", "shapes": [("circle", (5,)), ("rectangle", (8, 3)), ("triangle", (3, 4, 5))]},
            {"slug": "garden", "topic": "花园地块", "shapes": [("circle", (4,)), ("rectangle", (12, 6)), ("triangle", (6, 8, 10))]},
            {"slug": "parts", "topic": "精密零件", "shapes": [("circle", (1.2,)), ("rectangle", (3.4, 2.1)), ("triangle", (6, 8, 10))]},
            {"slug": "stage", "topic": "舞台设计", "shapes": [("circle", (7,)), ("rectangle", (15, 8)), ("triangle", (9, 9, 9))]},
            {"slug": "city", "topic": "城市广场", "shapes": [("circle", (10,)), ("rectangle", (20, 14)), ("triangle", (13, 14, 15))]},
            {"slug": "tiles", "topic": "瓷砖拼花", "shapes": [("circle", (2.5,)), ("rectangle", (4, 4)), ("triangle", (5, 6, 7))]},
            {"slug": "pool", "topic": "泳池轮廓", "shapes": [("circle", (6,)), ("rectangle", (25, 10)), ("triangle", (8, 15, 17))]},
            {"slug": "art", "topic": "艺术装置", "shapes": [("circle", (3,)), ("rectangle", (6, 9)), ("triangle", (7, 8, 9))]},
            {"slug": "farm", "topic": "农田分区", "shapes": [("circle", (9,)), ("rectangle", (30, 18)), ("triangle", (20, 20, 20))]},
            {"slug": "lights", "topic": "灯光范围", "shapes": [("circle", (4.5,)), ("rectangle", (7, 2)), ("triangle", (5, 5, 6))]},
            {"slug": "mixed", "topic": "混合图形", "shapes": [("circle", (11,)), ("rectangle", (9, 13)), ("triangle", (10, 12, 14))]},
        ],
    },
    {
        "slug": "enum-status",
        "title": "订单状态机：{topic}",
        "desc": "用 Enum 定义{topic}的订单状态与合法迁移，按事件序列推进并拒绝无效操作。",
        "tags": ["enum", "state-machine"],
        "build": _enum_status,
        "variants": [
            {"slug": "normal", "topic": "标准订单", "events": ["pay", "ship", "deliver"], "lookup": "PAID"},
            {"slug": "cancel", "topic": "取消订单", "events": ["cancel"], "lookup": "CANCELLED"},
            {"slug": "early-ship", "topic": "提前发货", "events": ["ship", "pay", "ship", "deliver"], "lookup": "SHIPPED"},
            {"slug": "double-pay", "topic": "重复支付", "events": ["pay", "pay", "ship"], "lookup": "DONE"},
            {"slug": "abandoned", "topic": "待支付订单", "events": ["ship"], "lookup": "PENDING"},
            {"slug": "full", "topic": "完整流程", "events": ["pay", "ship", "deliver", "cancel"], "lookup": "DELIVERED"},
            {"slug": "unknown", "topic": "未知事件", "events": ["pay", "refund", "ship"], "lookup": "REFUNDED"},
            {"slug": "cancel-late", "topic": "延迟取消", "events": ["pay", "cancel", "ship"], "lookup": "CANCELLED"},
            {"slug": "deliver-first", "topic": "错误顺序", "events": ["deliver", "ship", "pay", "ship", "deliver"], "lookup": "SHIPPED"},
            {"slug": "cancelled", "topic": "已取消订单", "events": ["cancel", "pay", "ship"], "lookup": "CANCELLED"},
            {"slug": "shipped", "topic": "已发货订单", "events": ["pay", "ship"], "lookup": "PAID"},
        ],
    },
    {
        "slug": "sqlite-report",
        "title": "SQLite 报表：{topic}",
        "desc": "在内存 SQLite 中建表并写入{topic}，用 GROUP BY、AVG 与 ORDER BY 生成分类销售报表。",
        "tags": ["database", "sqlite"],
        "build": _sqlite_report,
        "variants": [
            {"slug": "electronics", "topic": "电子产品", "rows": [("硬件", 1280.0, 2), ("软件", 860.0, 5), ("硬件", 540.0, 1), ("服务", 720.0, 3), ("软件", 990.0, 6)]},
            {"slug": "books", "topic": "图书销售", "rows": [("技术", 89.0, 4), ("文学", 69.0, 3), ("技术", 128.0, 2), ("童书", 45.0, 8), ("文学", 52.0, 5)]},
            {"slug": "cafe", "topic": "咖啡门店", "rows": [("饮品", 38.5, 20), ("甜点", 28.0, 12), ("饮品", 42.0, 18), ("轻食", 58.0, 9), ("甜点", 32.0, 10)]},
            {"slug": "garden", "topic": "园艺用品", "rows": [("工具", 66.0, 5), ("花盆", 88.0, 8), ("土壤", 120.0, 10), ("工具", 210.0, 3), ("花盆", 45.0, 12)]},
            {"slug": "sports", "topic": "运动装备", "rows": [("鞋类", 599.0, 3), ("服装", 299.0, 6), ("配件", 79.0, 10), ("鞋类", 899.0, 2), ("配件", 129.0, 5)]},
            {"slug": "office", "topic": "办公采购", "rows": [("电子", 1299.0, 1), ("耗材", 45.0, 20), ("家具", 899.0, 2), ("耗材", 28.0, 30), ("电子", 240.0, 4)]},
            {"slug": "music", "topic": "音乐课程", "rows": [("钢琴", 480.0, 3), ("吉他", 320.0, 5), ("声乐", 260.0, 4), ("钢琴", 480.0, 2), ("吉他", 150.0, 6)]},
            {"slug": "travel", "topic": "旅行产品", "rows": [("亚洲", 2200.0, 2), ("欧洲", 3600.0, 1), ("国内", 980.0, 4), ("亚洲", 1800.0, 3), ("欧洲", 2750.0, 2)]},
            {"slug": "farm", "topic": "农产品", "rows": [("蔬菜", 120.0, 10), ("水果", 260.0, 6), ("谷物", 95.0, 20), ("水果", 180.0, 8), ("蔬菜", 150.0, 12)]},
            {"slug": "pet", "topic": "宠物商店", "rows": [("猫粮", 128.0, 8), ("猫砂", 39.0, 12), ("玩具", 25.0, 15), ("猫粮", 168.0, 4), ("护理", 89.0, 6)]},
            {"slug": "hardware", "topic": "五金订单", "rows": [("工具", 220.0, 4), ("紧固件", 80.0, 50), ("工具", 460.0, 2), ("安全", 155.0, 8), ("紧固件", 95.0, 40)]},
        ],
    },
]

MEDIUM_EXAMPLES_ROUND13 = build_examples(
    difficulty="intermediate",
    prefix="lib-medium",
    start=166,
    families=MEDIUM_FAMILIES,
)
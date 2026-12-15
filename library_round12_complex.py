"""One hundred additional advanced examples for the round-12 library.

Ten families cover heuristic search, negative-weight shortest paths, Huffman
coding, exact linear algebra, transactional ledgers, design patterns, maze
solving, a perceptron, and K-means.  Each family ships ten themed datasets.
"""

from __future__ import annotations

from library_round12_common import build_examples, render


def _astar(variant):
    return render(
        """
        import heapq

        grid = __GRID__
        start = goal = None
        for row_index, row in enumerate(grid):
            for column_index, cell in enumerate(row):
                if cell == "S":
                    start = (row_index, column_index)
                elif cell == "G":
                    goal = (row_index, column_index)
        rows, columns = len(grid), len(grid[0])

        def heuristic(node):
            return abs(node[0] - goal[0]) + abs(node[1] - goal[1])

        frontier = [(heuristic(start), 0, start)]
        came_from = {start: None}
        cost = {start: 0}
        while frontier:
            estimate, spent, current = heapq.heappop(frontier)
            if current == goal:
                break
            if spent > cost[current]:
                continue
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = current[0] + dr, current[1] + dc
                if not (0 <= nr < rows and 0 <= nc < columns):
                    continue
                if grid[nr][nc] == "#":
                    continue
                neighbor = (nr, nc)
                new_cost = spent + 1
                if new_cost < cost.get(neighbor, 10 ** 9):
                    cost[neighbor] = new_cost
                    came_from[neighbor] = current
                    heapq.heappush(frontier, (new_cost + heuristic(neighbor), new_cost, neighbor))

        if goal not in came_from:
            print("目标不可达")
        else:
            path = []
            node = goal
            while node is not None:
                path.append(node)
                node = came_from[node]
            path.reverse()
            marks = set(path)
            print("地图:")
            for row_index, row in enumerate(grid):
                line = "".join(
                    "*" if (row_index, column_index) in marks and cell not in "SG" else cell
                    for column_index, cell in enumerate(row)
                )
                print(" ", line)
            print("最短步数:", cost[goal])
            print("路径:", path)
            print("代价表节点数:", len(cost))
        """,
        grid=repr(variant["grid"]),
    )


def _bellman_ford(variant):
    return render(
        """
        graph = __GRAPH__
        edges = [
            (left, right, weight)
            for left in graph
            for right, weight in graph[left].items()
        ]
        source = __SOURCE__
        distance = {node: float("inf") for node in graph}
        distance[source] = 0
        for round_index in range(len(graph) - 1):
            changed = False
            for left, right, weight in edges:
                if distance[left] + weight < distance[right]:
                    distance[right] = distance[left] + weight
                    changed = True
            if not changed:
                break
        negative_cycle = any(
            distance[left] + weight < distance[right]
            for left, right, weight in edges
        )
        print("源点:", source, "边数:", len(edges))
        for node in sorted(distance):
            value = "不可达" if distance[node] == float("inf") else distance[node]
            print(f"{node:<6} {value}")
        print("存在负权环:", negative_cycle)
        """,
        graph=repr(variant["graph"]),
        source=repr(variant["source"]),
    )


def _huffman(variant):
    return render(
        """
        import heapq
        from collections import Counter

        text = __TEXT__
        counts = Counter(text)
        heap = [[weight, [character, ""]] for character, weight in counts.items()]
        heapq.heapify(heap)
        while len(heap) > 1:
            left = heapq.heappop(heap)
            right = heapq.heappop(heap)
            for pair in left[1:]:
                pair[1] = "0" + pair[1]
            for pair in right[1:]:
                pair[1] = "1" + pair[1]
            heapq.heappush(heap, [left[0] + right[0]] + left[1:] + right[1:])
        codes = sorted(heap[0][1:], key=lambda pair: (len(pair[1]), pair[0]))
        code_map = dict(codes)
        print("字符频率:", dict(counts))
        print("编码表:")
        for character, code in codes:
            print(f"  {character!r}: {code}")
        encoded = "".join(code_map[character] for character in text)
        print("原文长度:", len(text), "编码长度:", len(encoded))
        print("按 8 位字符计的压缩比:", f"{len(encoded) / (len(text) * 8):.1%}")
        print("编码开头:", encoded[:60])
        """,
        text=repr(variant["text"]),
    )


def _gaussian(variant):
    return render(
        """
        from fractions import Fraction

        matrix = __MATRIX__
        rows = len(matrix)
        augmented = [[Fraction(value) for value in row] for row in matrix]
        for column in range(rows):
            pivot = next(
                row for row in range(column, rows)
                if augmented[row][column] != 0
            )
            augmented[column], augmented[pivot] = augmented[pivot], augmented[column]
            divisor = augmented[column][column]
            augmented[column] = [value / divisor for value in augmented[column]]
            for row in range(rows):
                if row == column:
                    continue
                factor = augmented[row][column]
                augmented[row] = [
                    current - factor * top
                    for current, top in zip(augmented[row], augmented[column])
                ]
        print("单位行阶梯形:")
        for row in augmented:
            print(" ", [str(value) for value in row])
        solution = [augmented[row][-1] for row in range(rows)]
        print("解:", [str(value) for value in solution])
        print("校验:", [sum(Fraction(matrix[row][column]) * solution[column] for column in range(rows)) for row in range(rows)])
        """,
        matrix=repr(variant["matrix"]),
    )


def _ledger(variant):
    return render(
        """
        from dataclasses import dataclass, field

        class InsufficientFunds(Exception):
            pass

        @dataclass
        class Transaction:
            kind: str
            amount: float
            note: str

        @dataclass
        class Account:
            owner: str
            balance: float = 0.0
            history: list = field(default_factory=list)

            def apply(self, transaction):
                if transaction.kind == "deposit":
                    self.balance += transaction.amount
                elif transaction.kind == "withdraw":
                    if transaction.amount > self.balance:
                        raise InsufficientFunds(transaction.amount)
                    self.balance -= transaction.amount
                elif transaction.kind == "fee":
                    self.balance -= transaction.amount
                else:
                    raise ValueError("未知交易类型: " + transaction.kind)
                self.history.append(transaction)

        account = Account(__OWNER__)
        transactions = __DATA__
        for kind, amount, note in transactions:
            try:
                account.apply(Transaction(kind, amount, note))
                print(f"{kind:<8} {amount:>8.2f} 余额={account.balance:>9.2f} {note}")
            except InsufficientFunds as error:
                print(f"拒绝取款 {error.args[0]:.2f}: 余额不足")
        print("最终余额:", f"{account.balance:.2f}")
        print("流水条数:", len(account.history))
        """,
        owner=repr(variant["owner"]),
        data=repr(variant["transactions"]),
    )


def _observer(variant):
    return render(
        """
        class Stock:
            def __init__(self, symbol, price):
                self.symbol = symbol
                self.price = price
                self.observers = []

            def subscribe(self, observer):
                self.observers.append(observer)

            def update(self, price):
                old = self.price
                self.price = price
                direction = "上涨" if price > old else "下跌" if price < old else "持平"
                print(f"{self.symbol}: {old} -> {price} ({direction})")
                for observer in self.observers:
                    observer(self.symbol, old, price)

        class Alert:
            def __init__(self, threshold):
                self.threshold = threshold
                self.triggered = 0

            def __call__(self, symbol, old, new):
                if new >= self.threshold > old:
                    self.triggered += 1
                    print(f"  [提醒] {symbol} 突破 {self.threshold}")

        class Recorder:
            def __init__(self):
                self.changes = []

            def __call__(self, symbol, old, new):
                self.changes.append((symbol, old, new))

        stock = Stock(__SYMBOL__, __START__)
        alert = Alert(__THRESHOLD__)
        recorder = Recorder()
        stock.subscribe(alert)
        stock.subscribe(recorder)
        for price in __PRICES__:
            stock.update(price)
        print("共记录变动:", len(recorder.changes))
        print("提醒触发次数:", alert.triggered)
        """,
        symbol=repr(variant["symbol"]),
        start=repr(variant["start"]),
        threshold=repr(variant["threshold"]),
        prices=repr(variant["prices"]),
    )


def _command_editor(variant):
    return render(
        """
        class Editor:
            def __init__(self):
                self.text = ""
                self.undo_stack = []
                self.redo_stack = []

            def run(self, command):
                self.undo_stack.append(self.text)
                self.redo_stack.clear()
                if command[0] == "append":
                    self.text += command[1]
                elif command[0] == "delete":
                    self.text = self.text[:command[1]]
                elif command[0] == "replace":
                    self.text = command[1]
                print(f"{command[0]:<8} -> {self.text!r}")

            def undo(self):
                if self.undo_stack:
                    self.redo_stack.append(self.text)
                    self.text = self.undo_stack.pop()
                    print(f"undo     -> {self.text!r}")

            def redo(self):
                if self.redo_stack:
                    self.undo_stack.append(self.text)
                    self.text = self.redo_stack.pop()
                    print(f"redo     -> {self.text!r}")

        editor = Editor()
        commands = __COMMANDS__
        actions = __ACTIONS__
        for action, index in actions:
            if action == "run":
                editor.run(commands[index])
            elif action == "undo":
                editor.undo()
            else:
                editor.redo()
        print("最终文本:", editor.text)
        print("可撤销步数:", len(editor.undo_stack))
        """,
        commands=repr(variant["commands"]),
        actions=repr(variant["actions"]),
    )


def _maze(variant):
    return render(
        """
        from collections import deque

        maze = __MAZE__
        start = goal = None
        for row_index, row in enumerate(maze):
            for column_index, cell in enumerate(row):
                if cell == "S":
                    start = (row_index, column_index)
                elif cell == "G":
                    goal = (row_index, column_index)
        rows, columns = len(maze), len(maze[0])
        queue = deque([start])
        parent = {start: None}
        order = []
        while queue:
            current = queue.popleft()
            order.append(current)
            if current == goal:
                break
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                neighbor = (current[0] + dr, current[1] + dc)
                if (0 <= neighbor[0] < rows and 0 <= neighbor[1] < columns
                        and maze[neighbor[0]][neighbor[1]] != "#"
                        and neighbor not in parent):
                    parent[neighbor] = current
                    queue.append(neighbor)
        if goal not in parent:
            print("迷宫无解")
        else:
            path = set()
            node = goal
            while node is not None:
                path.add(node)
                node = parent[node]
            print("迷宫:")
            for row_index, row in enumerate(maze):
                line = "".join(
                    "*" if (row_index, column_index) in path and cell not in "SG" else cell
                    for column_index, cell in enumerate(row)
                )
                print(" ", line)
            print("路径长度:", len(path))
            print("探索格数:", len(order))
        """,
        maze=repr(variant["maze"]),
    )


def _perceptron(variant):
    return render(
        """
        class Perceptron:
            def __init__(self, learning_rate=0.1):
                self.weights = [0.0, 0.0]
                self.bias = 0.0
                self.rate = learning_rate

            def predict(self, features):
                total = sum(
                    weight * value
                    for weight, value in zip(self.weights, features)
                ) + self.bias
                return 1 if total >= 0 else 0

            def train(self, samples, epochs):
                for epoch in range(epochs):
                    errors = 0
                    for features, label in samples:
                        guess = self.predict(features)
                        error = label - guess
                        if error:
                            errors += 1
                            self.weights = [
                                weight + self.rate * error * value
                                for weight, value in zip(self.weights, features)
                            ]
                            self.bias += self.rate * error
                    if errors == 0:
                        print("在第", epoch + 1, "轮收敛")
                        break
                return self

        samples = __DATA__
        model = Perceptron(__RATE__).train(samples, __EPOCHS__)
        print("权重:", [round(value, 3) for value in model.weights], "偏置:", round(model.bias, 3))
        correct = 0
        for features, label in samples:
            prediction = model.predict(features)
            correct += prediction == label
            print(features, "预测=", prediction, "实际=", label)
        print("准确率:", f"{correct / len(samples):.0%}")
        """,
        data=repr(variant["samples"]),
        rate=repr(variant["rate"]),
        epochs=repr(variant["epochs"]),
    )


def _kmeans(variant):
    return render(
        """
        import math

        points = __POINTS__
        k = __K__
        centroids = [points[index] for index in range(k)]
        clusters = []
        for iteration in range(1, __ITERATIONS__ + 1):
            clusters = [[] for _ in range(k)]
            for point in points:
                distances = [math.dist(point, center) for center in centroids]
                nearest = distances.index(min(distances))
                clusters[nearest].append(point)
            moved = 0.0
            new_centroids = []
            for index, cluster in enumerate(clusters):
                if cluster:
                    center = (
                        sum(point[0] for point in cluster) / len(cluster),
                        sum(point[1] for point in cluster) / len(cluster),
                    )
                else:
                    center = centroids[index]
                moved = max(moved, math.dist(center, centroids[index]))
                new_centroids.append(center)
            centroids = new_centroids
            print(f"第 {iteration} 轮 移动={moved:.3f}")
            if moved < 1e-9:
                break
        print("最终质心:", [(round(x, 2), round(y, 2)) for x, y in centroids])
        for index, cluster in enumerate(clusters):
            print(f"簇 {index}:", cluster)
        """,
        points=repr(variant["points"]),
        k=repr(variant["k"]),
        iterations=repr(variant["iterations"]),
    )


COMPLEX_FAMILIES = [
    {
        "slug": "astar",
        "title": "A* 寻路：{topic}",
        "desc": "在{topic}的网格地图上用 A* 启发式搜索最短路径，比较代价表与曼哈顿距离。",
        "tags": ["search", "graphs"],
        "build": _astar,
        "variants": [
            {"slug": "warehouse", "topic": "仓库拣货", "grid": ["S.....#", ".###..#", ".#....#", ".#.##.#", ".#....#", ".####.#", "#....G#"]},
            {"slug": "museum", "topic": "博物馆导览", "grid": ["S.....#", ".##...#", ".#.##.#", ".#....#", ".####.#", "......#", "#####G#"]},
            {"slug": "campus", "topic": "校园地图", "grid": ["S......#", ".####..#", ".#..#..#", ".#.##..#", ".#.....#", ".#####.#", ".......#", "######G#"]},
            {"slug": "garage", "topic": "地下车库", "grid": ["S......#", ".#.###.#", ".#.#...#", ".#.#.#.#", ".#...#.#", ".###.#.#", ".....#.#", "#####G.#"]},
            {"slug": "subway", "topic": "地铁换乘", "grid": ["S....#", ".###.#", ".#...#", ".#.#.#", ".#...#", "####G#"]},
            {"slug": "library", "topic": "图书馆书架", "grid": ["S.....#", ".#.##.#", ".#....#", ".##.#.#", "...#..#", ".#....#", "#.###G#"]},
            {"slug": "hospital", "topic": "医院走廊", "grid": ["S......#", "###.##.#", "...#...#", ".#.#.#.#", ".#...#.#", ".###.#.#", ".....#.#", "#####G.#"]},
            {"slug": "airport", "topic": "机场航站楼", "grid": ["S.....#", ".#.#..#", ".#.#..#", ".#....#", ".####.#", "#####G#"]},
            {"slug": "park", "topic": "公园步道", "grid": ["S.......#", ".######.#", ".#....#.#", ".#.##.#.#", ".#.#..#.#", ".#.#.##.#", ".#....#.#", ".######.#", "#######G#"]},
            {"slug": "office", "topic": "办公楼层", "grid": ["S.#...#", ".#.#..#", ".#.#..#", ".#....#", ".###..#", "......#", "#####G#"]},
        ],
    },
    {
        "slug": "bellman-ford",
        "title": "负权最短路：{topic}",
        "desc": "用 Bellman-Ford 算法计算{topic}中带负权边的单源最短路，并检测负权环。",
        "tags": ["graphs", "shortest-path"],
        "build": _bellman_ford,
        "variants": [
            {"slug": "classic", "topic": "经典负权图", "source": "A", "graph": {"A": {"B": 6, "C": 7}, "B": {"C": 8, "D": 5, "E": -4}, "C": {"D": -3, "E": 9}, "D": {"B": -2}, "E": {"D": 7}}},
            {"slug": "coupon", "topic": "优惠券网络", "source": "原价", "graph": {"原价": {"优惠券": -5, "会员": -2}, "优惠券": {"折上折": -3}, "会员": {"折上折": 1}, "折上折": {}}},
            {"slug": "route", "topic": "运输路线", "source": "仓库", "graph": {"仓库": {"中转A": 4, "中转B": 8}, "中转A": {"终点": 6, "中转B": -2}, "中转B": {"终点": 3}, "终点": {}}},
            {"slug": "exchange", "topic": "兑换网络", "source": "CNY", "graph": {"CNY": {"USD": 7, "JPY": 20}, "USD": {"JPY": 3, "EUR": 6}, "JPY": {"CNY": -1}, "EUR": {"CNY": 2}}},
            {"slug": "discount", "topic": "折扣链路", "source": "S", "graph": {"S": {"A": 5, "B": 2}, "A": {"C": 4, "B": -1}, "B": {"C": 5, "D": 6}, "C": {"D": 3}, "D": {}}},
            {"slug": "mixed", "topic": "混合权重", "source": "0", "graph": {"0": {"1": 4, "2": 5}, "1": {"2": -3, "3": 6}, "2": {"3": 2, "4": 4}, "3": {"4": -2}, "4": {}}},
            {"slug": "refund", "topic": "退款流程", "source": "订单", "graph": {"订单": {"审核": 3, "退款": -4}, "审核": {"退款": 2, "归档": 5}, "退款": {"归档": 1}, "归档": {}}},
            {"slug": "grid", "topic": "网格权重", "source": "a", "graph": {"a": {"b": 2, "c": 6}, "b": {"c": -1, "d": 5}, "c": {"d": 2, "e": 4}, "d": {"e": 3}, "e": {}}},
            {"slug": "bonus", "topic": "奖金链路", "source": "base", "graph": {"base": {"team": 5, "bonus": -2}, "team": {"bonus": -1, "final": 4}, "bonus": {"final": 3}, "final": {}}},
            {"slug": "network", "topic": "通信网络", "source": "H1", "graph": {"H1": {"H2": 3, "H3": 8}, "H2": {"H3": -2, "H4": 6}, "H3": {"H4": 1}, "H4": {"H5": 2}, "H5": {}}},
        ],
    },
    {
        "slug": "huffman",
        "title": "哈夫曼编码：{topic}",
        "desc": "统计{topic}的字符频率，构建哈夫曼树并生成长短不一的编码。",
        "tags": ["compression", "trees"],
        "build": _huffman,
        "variants": [
            {"slug": "abracadabra", "topic": "经典咒语", "text": "abracadabra"},
            {"slug": "mississippi", "topic": "长词样本", "text": "mississippi"},
            {"slug": "banana", "topic": "香蕉短语", "text": "banana bandana"},
            {"slug": "hello", "topic": "问候语", "text": "hello huffman"},
            {"slug": "pangram", "topic": "全字母句", "text": "the quick brown fox"},
            {"slug": "pyodide", "topic": "浏览器内核", "text": "python pyodide"},
            {"slug": "compress", "topic": "压缩主题", "text": "data compression works"},
            {"slug": "library", "topic": "代码库", "text": "library example code"},
            {"slug": "brand", "topic": "站点名称", "text": "zzurvanaes"},
            {"slug": "runs", "topic": "频率悬殊", "text": "aaaaabbbbcccdde"},
        ],
    },
    {
        "slug": "gaussian",
        "title": "高斯消元：{topic}",
        "desc": "用分数精确运算和行变换求解{topic}的三元一次方程组。",
        "tags": ["linear-algebra", "fractions"],
        "build": _gaussian,
        "variants": [
            {"slug": "classic", "topic": "经典方程组", "matrix": [[2, 1, -1, 1], [-3, -1, 2, 1], [-2, 1, 2, 6]]},
            {"slug": "unique", "topic": "唯一解", "matrix": [[1, 2, 1, 4], [0, 3, -1, -7], [2, 1, 1, 7]]},
            {"slug": "integer", "topic": "整数解", "matrix": [[2, -1, 1, 4], [1, 1, 1, 1], [3, 2, -1, 11]]},
            {"slug": "symmetric", "topic": "对称系数", "matrix": [[1, -1, 2, -1], [0, 2, 1, 12], [3, 1, -1, 3]]},
            {"slug": "zero", "topic": "含零变量", "matrix": [[2, 3, -1, 11], [1, -1, 2, 3], [-1, 2, 1, -2]]},
            {"slug": "negative", "topic": "负解方程组", "matrix": [[1, 2, 3, 9], [2, -1, 1, -2], [3, 1, -2, -5]]},
            {"slug": "ones", "topic": "单位解", "matrix": [[2, 1, 0, 3], [1, 3, 1, 5], [0, 1, 4, 5]]},
            {"slug": "mixed", "topic": "混合符号", "matrix": [[1, 1, 1, 4], [2, -1, 3, 19], [0, 1, -2, -7]]},
            {"slug": "triple", "topic": "三元组合", "matrix": [[3, 1, 2, 7], [1, -2, 1, -5], [2, 3, -1, 14]]},
            {"slug": "fraction", "topic": "分数结果", "matrix": [[2, -1, 1, -5], [-1, 3, 2, 20], [1, 1, -1, -1]]},
        ],
    },
    {
        "slug": "bank-ledger",
        "title": "银行流水引擎：{topic}",
        "desc": "用 dataclass 和自定义异常处理{topic}的存取款流水，输出余额与记录条数。",
        "tags": ["dataclasses", "exceptions"],
        "build": _ledger,
        "variants": [
            {"slug": "salary", "topic": "工资账户", "owner": "林夏", "transactions": [("deposit", 1200, "工资"), ("withdraw", 300, "房租"), ("fee", 8, "管理费"), ("withdraw", 1000, "大额支出")]},
            {"slug": "reimburse", "topic": "报销账户", "owner": "周远", "transactions": [("deposit", 500, "报销"), ("withdraw", 120, "餐饮"), ("fee", 5, "手续费")]},
            {"slug": "redpacket", "topic": "红包账户", "owner": "陈一", "transactions": [("deposit", 80, "红包"), ("withdraw", 50, "话费"), ("withdraw", 40, "余额不足测试")]},
            {"slug": "savings", "topic": "储蓄账户", "owner": "苏禾", "transactions": [("deposit", 3000, "转入"), ("withdraw", 800, "学费"), ("fee", 12, "年费")]},
            {"slug": "shop", "topic": "小店流水", "owner": "老王", "transactions": [("deposit", 260, "营业额"), ("withdraw", 90, "进货"), ("fee", 3, "平台费"), ("deposit", 140, "营业额")]},
            {"slug": "travel", "topic": "旅行预算", "owner": "小敏", "transactions": [("deposit", 1500, "预算"), ("withdraw", 420, "机票"), ("withdraw", 380, "酒店"), ("fee", 6, "汇兑费")]},
            {"slug": "freelance", "topic": "自由职业", "owner": "阿杰", "transactions": [("deposit", 900, "项目款"), ("fee", 27, "服务费"), ("withdraw", 600, "设备")]},
            {"slug": "family", "topic": "家庭账户", "owner": "周家", "transactions": [("deposit", 2000, "共同基金"), ("withdraw", 650, "水电"), ("withdraw", 400, "教育"), ("fee", 9, "管理费")]},
            {"slug": "startup", "topic": "创业账户", "owner": "Zz Labs", "transactions": [("deposit", 5000, "投资款"), ("withdraw", 1200, "服务器"), ("fee", 25, "银行费"), ("withdraw", 5000, "超支测试")]},
            {"slug": "bonus", "topic": "年终奖金", "owner": "赵川", "transactions": [("deposit", 1800, "奖金"), ("fee", 18, "税费"), ("withdraw", 500, "礼物"), ("withdraw", 1300, "旅行")]},
        ],
    },
    {
        "slug": "observer",
        "title": "观察者模式：{topic}",
        "desc": "实现{topic}的观察者订阅，在价格突破阈值时触发提醒并记录变动。",
        "tags": ["design-patterns", "events"],
        "build": _observer,
        "variants": [
            {"slug": "acme", "topic": "科技股提醒", "symbol": "ACME", "start": 100, "threshold": 110, "prices": [98, 104, 109, 111, 108, 115]},
            {"slug": "orbit", "topic": "卫星板块", "symbol": "ORBIT", "start": 50, "threshold": 55, "prices": [48, 52, 54, 56, 55, 60]},
            {"slug": "pyco", "topic": "软件板块", "symbol": "PYCO", "start": 80, "threshold": 85, "prices": [78, 82, 84, 86, 87]},
            {"slug": "zeta", "topic": "小盘股", "symbol": "ZETA", "start": 20, "threshold": 25, "prices": [19, 21, 24, 26, 23]},
            {"slug": "luna", "topic": "能源板块", "symbol": "LUNA", "start": 300, "threshold": 320, "prices": [295, 310, 319, 322]},
            {"slug": "data", "topic": "数据服务", "symbol": "DATA", "start": 45, "threshold": 50, "prices": [44, 46, 49, 51, 48]},
            {"slug": "code", "topic": "开发者工具", "symbol": "CODE", "start": 12, "threshold": 15, "prices": [11, 13, 14, 16]},
            {"slug": "wave", "topic": "通信板块", "symbol": "WAVE", "start": 60, "threshold": 65, "prices": [59, 61, 64, 66]},
            {"slug": "neon", "topic": "新材料", "symbol": "NEON", "start": 25, "threshold": 30, "prices": [24, 27, 29, 31]},
            {"slug": "fire", "topic": "热门概念", "symbol": "FIRE", "start": 90, "threshold": 100, "prices": [88, 95, 99, 101, 98]},
        ],
    },
    {
        "slug": "command-editor",
        "title": "命令模式编辑器：{topic}",
        "desc": "用命令模式为{topic}的文本编辑实现撤销与重做。",
        "tags": ["design-patterns", "undo"],
        "build": _command_editor,
        "variants": [
            {"slug": "greeting", "topic": "问候文本", "commands": [("append", "Hello"), ("append", " Python"), ("undo", None), ("redo", None)], "actions": [("run", 0), ("run", 1), ("undo", None), ("redo", None)]},
            {"slug": "sentence", "topic": "句子编辑", "commands": [("append", "代码"), ("append", "改变世界"), ("delete", 4), ("replace", "代码运行世界")], "actions": [("run", 0), ("run", 1), ("undo", None), ("run", 2), ("redo", None)]},
            {"slug": "draft", "topic": "草稿整理", "commands": [("replace", "第一版草稿"), ("append", "，补充说明"), ("undo", None), ("undo", None)], "actions": [("run", 0), ("run", 1), ("undo", None), ("undo", None)]},
            {"slug": "todo", "topic": "待办清单", "commands": [("append", "写代码"), ("append", "、测试"), ("append", "、发布"), ("delete", 5)], "actions": [("run", 0), ("run", 1), ("run", 2), ("run", 3)]},
            {"slug": "notes", "topic": "学习笔记", "commands": [("append", "列表"), ("append", "推导式"), ("replace", "字典与集合")], "actions": [("run", 0), ("undo", None), ("run", 2), ("redo", None)]},
            {"slug": "title", "topic": "标题润色", "commands": [("replace", "Python 示例"), ("append", " 500 篇"), ("undo", None), ("redo", None), ("delete", 6)], "actions": [("run", 0), ("run", 1), ("run", 2), ("run", 3), ("run", 4)]},
            {"slug": "config", "topic": "配置文本", "commands": [("append", "debug=true"), ("append", ";port=8080"), ("delete", 11)], "actions": [("run", 0), ("run", 1), ("undo", None), ("redo", None), ("run", 2)]},
            {"slug": "poem", "topic": "短诗排版", "commands": [("append", "春眠不觉晓"), ("append", "，处处闻啼鸟"), ("undo", None), ("redo", None)], "actions": [("run", 0), ("run", 1), ("undo", None), ("redo", None)]},
            {"slug": "log", "topic": "日志草稿", "commands": [("append", "start"), ("append", " -> done"), ("replace", "start -> verify -> done")], "actions": [("run", 0), ("run", 1), ("run", 2), ("undo", None)]},
            {"slug": "clean", "topic": "清理文本", "commands": [("append", "  多余空格  "), ("replace", "干净文本"), ("append", "！")], "actions": [("run", 0), ("run", 1), ("run", 2), ("undo", None), ("redo", None)]},
        ],
    },
    {
        "slug": "maze-solver",
        "title": "迷宫求解：{topic}",
        "desc": "用 BFS 求解{topic}的字符迷宫，并用星号渲染最短路径。",
        "tags": ["graphs", "maze"],
        "build": _maze,
        "variants": [
            {"slug": "small", "topic": "小型迷宫", "maze": ["S..#", ".#..", "..#.", "...G"]},
            {"slug": "corridor", "topic": "回廊迷宫", "maze": ["S....", "####.", "....#", ".####", ".G..."]},
            {"slug": "island", "topic": "岛屿迷宫", "maze": ["S.....#", ".###..#", ".#....#", ".#.##.#", ".#....#", ".####.#", "#....G#"]},
            {"slug": "grid", "topic": "方格迷宫", "maze": ["S......#", ".####..#", ".#..#..#", ".#.##..#", ".#.....#", ".#####.#", ".......#", "######G#"]},
            {"slug": "spiral", "topic": "螺旋通道", "maze": ["S...#", ".#.#.", ".#.#.", ".#...", ".###G"]},
            {"slug": "twin", "topic": "双走廊", "maze": ["S.....#", ".#.##.#", ".#....#", ".##.#.#", "...#..#", ".#....#", "#.###G#"]},
            {"slug": "garden", "topic": "花园小径", "maze": ["S....#", ".###.#", ".#...#", ".#.#.#", ".#...#", "####G#"]},
            {"slug": "tower", "topic": "塔楼迷宫", "maze": ["S.......#", ".######.#", ".#....#.#", ".#.##.#.#", ".#....#.#", ".######.#", "#######G#"]},
            {"slug": "zigzag", "topic": "锯齿迷宫", "maze": ["S.#...#", ".#.#..#", ".#.#..#", ".#....#", ".###..#", "......#", "#####G#"]},
            {"slug": "wide", "topic": "宽幅迷宫", "maze": ["S......#", ".#.###.#", ".#.#...#", ".#.#.#.#", ".#...#.#", ".###.#.#", ".....#.#", "#####G.#"]},
        ],
    },
    {
        "slug": "perceptron",
        "title": "感知机训练：{topic}",
        "desc": "从零实现感知机学习{topic}的逻辑门，观察权重、偏置与收敛轮次。",
        "tags": ["machine-learning", "neural-networks"],
        "build": _perceptron,
        "variants": [
            {"slug": "and", "topic": "逻辑与门", "samples": [((0, 0), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1)], "rate": 0.1, "epochs": 20},
            {"slug": "or", "topic": "逻辑或门", "samples": [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 1)], "rate": 0.1, "epochs": 20},
            {"slug": "nand", "topic": "逻辑与非门", "samples": [((0, 0), 1), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)], "rate": 0.1, "epochs": 20},
            {"slug": "identity", "topic": "恒等门", "samples": [((0, 0), 0), ((0, 1), 1), ((1, 0), 0), ((1, 1), 1)], "rate": 0.2, "epochs": 30},
            {"slug": "majority", "topic": "多数表决", "samples": [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 1)], "rate": 0.05, "epochs": 40},
            {"slug": "fast", "topic": "快速学习率", "samples": [((0, 0), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1)], "rate": 0.5, "epochs": 10},
            {"slug": "slow", "topic": "慢速学习率", "samples": [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 1)], "rate": 0.01, "epochs": 60},
            {"slug": "bias", "topic": "偏置学习", "samples": [((1, 1), 1), ((1, 2), 1), ((2, 1), 1), ((2, 2), 0)], "rate": 0.1, "epochs": 30},
            {"slug": "threshold", "topic": "数值阈值", "samples": [((1, 1), 0), ((2, 3), 0), ((4, 5), 1), ((6, 7), 1)], "rate": 0.1, "epochs": 30},
            {"slug": "repeat", "topic": "重复样本", "samples": [((0, 0), 0), ((0, 1), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1), ((1, 1), 1)], "rate": 0.2, "epochs": 20},
        ],
    },
    {
        "slug": "kmeans",
        "title": "K 均值聚类：{topic}",
        "desc": "用纯 Python 实现 K 均值算法，对{topic}的二维点集迭代聚类。",
        "tags": ["machine-learning", "clustering"],
        "build": _kmeans,
        "variants": [
            {"slug": "two", "topic": "两组点集", "points": [(1, 1), (1.5, 2), (3, 4), (5, 7), (3.5, 5), (4.5, 5), (3.5, 4.5)], "k": 2, "iterations": 10},
            {"slug": "three", "topic": "三簇分布", "points": [(0, 0), (0, 1), (5, 5), (5, 6), (10, 1), (10, 2)], "k": 3, "iterations": 10},
            {"slug": "wide", "topic": "横向分布", "points": [(1, 2), (2, 2.2), (3, 1.8), (8, 5), (9, 5.3), (10, 4.7)], "k": 2, "iterations": 10},
            {"slug": "tall", "topic": "纵向分布", "points": [(2, 1), (2.2, 2), (1.8, 3), (6, 8), (6.3, 9), (5.7, 10)], "k": 2, "iterations": 10},
            {"slug": "grid", "topic": "网格点集", "points": [(0, 0), (0, 4), (4, 0), (4, 4), (2, 2), (2, 2.2)], "k": 2, "iterations": 10},
            {"slug": "color", "topic": "颜色分组", "points": [(255, 0), (250, 5), (0, 255), (5, 250), (128, 128)], "k": 3, "iterations": 12},
            {"slug": "price", "topic": "价格分档", "points": [(10, 1), (12, 2), (50, 5), (52, 6), (90, 9), (95, 8)], "k": 3, "iterations": 10},
            {"slug": "geo", "topic": "坐标分簇", "points": [(1, 1), (1.2, 1.1), (10, 10), (10.5, 10.2), (20, 3)], "k": 2, "iterations": 10},
            {"slug": "dense", "topic": "密集点云", "points": [(0, 0), (0.2, 0.1), (0.1, 0.3), (5, 5), (5.1, 5.2), (5.2, 4.9)], "k": 2, "iterations": 10},
            {"slug": "four", "topic": "四象限", "points": [(1, 1), (9, 1), (1, 9), (9, 9), (5, 5)], "k": 4, "iterations": 10},
        ],
    },
]


COMPLEX_EXAMPLES_ROUND12 = build_examples(
    difficulty="advanced",
    prefix="lib-complex",
    start=66,
    families=COMPLEX_FAMILIES,
)
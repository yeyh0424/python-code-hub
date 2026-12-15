"""One hundred sixty-five additional advanced examples for round 13.

The advanced families implement graph and flow algorithms, backtracking
solvers, cellular automata, compression, a tiny expression parser, machine
learning from scratch and a minimax opponent.  Every snippet is deterministic
and uses only the standard library.
"""

from __future__ import annotations

from library_round12_common import build_examples, render


def _floyd(variant):
    return render(
        """
        INF = float("inf")
        edges = __EDGES__
        nodes = sorted({node for edge in edges for node in edge[:2]})
        index = {node: position for position, node in enumerate(nodes)}
        size = len(nodes)
        distance = [[INF] * size for _ in range(size)]
        for node in range(size):
            distance[node][node] = 0
        for start, end, weight in edges:
            left, right = index[start], index[end]
            distance[left][right] = min(distance[left][right], weight)
            distance[right][left] = min(distance[right][left], weight)
        for middle in range(size):
            for start in range(size):
                for end in range(size):
                    candidate = distance[start][middle] + distance[middle][end]
                    if candidate < distance[start][end]:
                        distance[start][end] = candidate
        print("节点:", nodes)
        print("最短距离矩阵:")
        print("      " + "".join(f"{node:>7}" for node in nodes))
        for start in range(size):
            row = "".join("   INF" if distance[start][end] == INF else f"{distance[start][end]:>7}" for end in range(size))
            print(f"{nodes[start]:<6}{row}")
        reachable = sum(1 for start in range(size) for end in range(size) if start != end and distance[start][end] < INF)
        print(f"可达有序对: {reachable}")
        eccentricity = max(max(value for value in row if value < INF) for row in distance)
        print(f"图直径: {eccentricity}")
        """,
        edges=repr(variant["edges"]),
    )


def _kruskal(variant):
    return render(
        """
        class DisjointSet:
            def __init__(self, nodes):
                self.parent = {node: node for node in nodes}
                self.rank = {node: 0 for node in nodes}

            def find(self, node):
                while self.parent[node] != node:
                    self.parent[node] = self.parent[self.parent[node]]
                    node = self.parent[node]
                return node

            def union(self, left, right):
                root_left = self.find(left)
                root_right = self.find(right)
                if root_left == root_right:
                    return False
                if self.rank[root_left] < self.rank[root_right]:
                    root_left, root_right = root_right, root_left
                self.parent[root_right] = root_left
                if self.rank[root_left] == self.rank[root_right]:
                    self.rank[root_left] += 1
                return True

        edges = __EDGES__
        nodes = sorted({node for edge in edges for node in edge[1:]})
        forest = DisjointSet(nodes)
        chosen = []
        total = 0
        for weight, left, right in sorted(edges):
            if forest.union(left, right):
                chosen.append((left, right, weight))
                total += weight
        print("所有边（按权重排序）:")
        for weight, left, right in sorted(edges):
            print(f"  {left}-{right}: {weight}")
        print("最小生成树:")
        for left, right, weight in chosen:
            print(f"  {left} -- {right}  ({weight})")
        print("总权重:", total)
        print("是否连通:", len(chosen) == len(nodes) - 1)
        """,
        edges=repr(variant["edges"]),
    )


def _max_flow(variant):
    return render(
        """
        from collections import defaultdict, deque

        edges = __EDGES__
        source = __SOURCE__
        sink = __SINK__
        capacity = defaultdict(lambda: defaultdict(int))
        network = defaultdict(set)
        for start, end, value in edges:
            capacity[start][end] += value
            network[start].add(end)
            network[end].add(start)

        def find_path():
            parent = {source: None}
            queue = deque([source])
            while queue:
                node = queue.popleft()
                for neighbor in network[node]:
                    if neighbor not in parent and capacity[node][neighbor] > 0:
                        parent[neighbor] = node
                        if neighbor == sink:
                            return parent
                        queue.append(neighbor)
            return None

        flow = 0
        rounds = 0
        while True:
            parent = find_path()
            if parent is None:
                break
            amount = float("inf")
            node = sink
            path = [sink]
            while parent[node] is not None:
                amount = min(amount, capacity[parent[node]][node])
                node = parent[node]
                path.append(node)
            node = sink
            while parent[node] is not None:
                capacity[parent[node]][node] -= amount
                capacity[node][parent[node]] += amount
                node = parent[node]
            flow += amount
            rounds += 1
            print(f"第 {rounds} 条增广路 {' -> '.join(reversed(path))}，流量 {amount}")
        print("最大流:", flow)
        print("增广轮数:", rounds)
        print("源点出边容量:", sum(value for start, _, value in edges if start == source))
        print("汇点入边容量:", sum(value for _, end, value in edges if end == sink))
        """,
        edges=repr(variant["edges"]),
        source=repr(variant["source"]),
        sink=repr(variant["sink"]),
    )


def _nqueens(variant):
    return render(
        """
        size = __SIZE__
        solutions = 0
        first_solution = None

        def place(row, columns, diagonal_down, diagonal_up, board):
            global solutions, first_solution
            if row == size:
                solutions += 1
                if first_solution is None:
                    first_solution = board[:]
                return
            for column in range(size):
                if column in columns or (row - column) in diagonal_down or (row + column) in diagonal_up:
                    continue
                columns.add(column)
                diagonal_down.add(row - column)
                diagonal_up.add(row + column)
                board.append(column)
                place(row + 1, columns, diagonal_down, diagonal_up, board)
                board.pop()
                columns.remove(column)
                diagonal_down.remove(row - column)
                diagonal_up.remove(row + column)

        place(0, set(), set(), set(), [])
        print(f"{size} 皇后问题解的数量: {solutions}")
        if first_solution is not None:
            for row, column in enumerate(first_solution):
                line = ["."] * size
                line[column] = "Q"
                print("  " + " ".join(line))
            print("首个解的列索引:", first_solution)
        print("搜索节点上界:", size ** size)
        """,
        size=repr(variant["size"]),
    )


_SOLVED_SUDOKU = (
    "534678912"
    "672195348"
    "198342567"
    "859761423"
    "426853791"
    "713924856"
    "961537284"
    "287419635"
    "345286179"
)


def _sudoku_with_blanks(blanks):
    cells = list(_SOLVED_SUDOKU)
    for index in blanks:
        cells[index] = "0"
    return "".join(cells)


def _sudoku(variant):
    return render(
        """
        puzzle = __PUZZLE__

        def show(board):
            for row in range(9):
                line = board[row * 9:(row + 1) * 9]
                print("  " + " ".join(str(line[column]) for column in range(9)))
                if row in (2, 5):
                    print("  " + "-" * 17)

        board = [int(character) for character in puzzle]

        def solve(position):
            if position == 81:
                return True
            if board[position] != 0:
                return solve(position + 1)
            row, column = divmod(position, 9)
            used = set(board[row * 9:(row + 1) * 9])
            used.update(board[column::9])
            box_row = row // 3 * 3
            box_column = column // 3 * 3
            for offset_row in range(3):
                for offset_column in range(3):
                    used.add(board[(box_row + offset_row) * 9 + box_column + offset_column])
            for value in range(1, 10):
                if value in used:
                    continue
                board[position] = value
                if solve(position + 1):
                    return True
                board[position] = 0
            return False

        print("题目:")
        show(board)
        solved = solve(0)
        print("求解成功:", solved)
        if solved:
            print("答案:")
            show([str(value) for value in board])
        print("空格数:", puzzle.count("0"))
        """,
        puzzle=repr(variant["puzzle"]),
    )


def _life(variant):
    return render(
        """
        live = {tuple(cell) for cell in __CELLS__}
        rows = __ROWS__
        columns = __COLUMNS__
        generations = __GENERATIONS__

        def show(cells, step):
            print(f"第 {step} 代，存活 {len(cells)}")
            for row in range(rows):
                print("  " + "".join("#" if (row, column) in cells else "." for column in range(columns)))

        show(live, 0)
        for step in range(1, generations + 1):
            counts = {}
            for row, column in live:
                for dr in (-1, 0, 1):
                    for dc in (-1, 0, 1):
                        if dr == 0 and dc == 0:
                            continue
                        neighbor = (row + dr, column + dc)
                        counts[neighbor] = counts.get(neighbor, 0) + 1
            next_live = {cell for cell, count in counts.items() if count == 3 or (count == 2 and cell in live)}
            live = {cell for cell in next_live if 0 <= cell[0] < rows and 0 <= cell[1] < columns}
            show(live, step)
        print("最终人口:", len(live))
        print("稳定状态:", live)
        """,
        cells=repr(variant["cells"]),
        rows=repr(variant["rows"]),
        columns=repr(variant["columns"]),
        generations=repr(variant["generations"]),
    )


def _markov(variant):
    return render(
        """
        import random
        from collections import defaultdict

        text = __TEXT__
        seed = __SEED__
        steps = __STEPS__
        words = text.split()
        model = defaultdict(list)
        for current, following in zip(words, words[1:]):
            model[current.lower()].append(following)
        rng = random.Random(seed)
        start = rng.choice([word for word in words[:-1]])
        generated = [start]
        for _ in range(steps):
            choices = model.get(generated[-1].lower())
            if not choices:
                break
            generated.append(rng.choice(choices))
        print("训练词数:", len(words))
        print("状态数:", len(model))
        print("转移样例:")
        for word in list(model)[:5]:
            print(f"  {word} -> {model[word]}")
        print("生成文本:")
        print(" ".join(generated))
        print("生成长度:", len(generated))
        """,
        text=repr(variant["text"]),
        seed=repr(variant["seed"]),
        steps=repr(variant["steps"]),
    )


def _lzw(variant):
    return render(
        """
        text = __TEXT__
        table = {character: index for index, character in enumerate(sorted(set(text)), 1)}
        next_code = len(table) + 1
        current = ""
        codes = []
        for character in text:
            combined = current + character
            if combined in table:
                current = combined
            else:
                codes.append(table[current])
                table[combined] = next_code
                next_code += 1
                current = character
        if current:
            codes.append(table[current])
        print("原文:", text)
        print("编码:", codes)
        print("字典大小:", len(table))

        lookup = {index: character for character, index in table.items()}
        next_code = len(lookup) + 1
        previous = lookup[codes[0]]
        result = [previous]
        for code in codes[1:]:
            if code in lookup:
                entry = lookup[code]
            elif code == next_code:
                entry = previous + previous[0]
            else:
                raise ValueError("无效编码")
            result.append(entry)
            lookup[next_code] = previous + entry[0]
            next_code += 1
            previous = entry
        decoded = "".join(result)
        print("解码:", decoded)
        print("还原成功:", decoded == text)
        print("压缩比:", f"{len(codes) / len(text):.2f} 码/字符")
        """,
        text=repr(variant["text"]),
    )


def _schema(variant):
    return render(
        """
        schema = __SCHEMA__
        documents = __DOCUMENTS__

        TYPE_MAP = {
            "object": dict,
            "array": list,
            "string": str,
            "number": (int, float),
            "integer": int,
            "boolean": bool,
        }

        def validate(value, rule, path="$"):
            errors = []
            expected = rule.get("type")
            if expected:
                python_type = TYPE_MAP[expected]
                if not isinstance(value, python_type) or (expected == "number" and isinstance(value, bool)):
                    return [f"{path}: 需要 {expected}"]
            if "minimum" in rule and isinstance(value, (int, float)) and value < rule["minimum"]:
                errors.append(f"{path}: 小于最小值 {rule['minimum']}")
            if "maximum" in rule and isinstance(value, (int, float)) and value > rule["maximum"]:
                errors.append(f"{path}: 大于最大值 {rule['maximum']}")
            if "minLength" in rule and len(value) < rule["minLength"]:
                errors.append(f"{path}: 长度小于 {rule['minLength']}")
            if "maxLength" in rule and len(value) > rule["maxLength"]:
                errors.append(f"{path}: 长度大于 {rule['maxLength']}")
            if isinstance(value, dict):
                for key in rule.get("required", []):
                    if key not in value:
                        errors.append(f"{path}: 缺少字段 {key}")
                for key, child in rule.get("properties", {}).items():
                    if key in value:
                        errors.extend(validate(value[key], child, f"{path}.{key}"))
            if isinstance(value, list) and "items" in rule:
                for index, item in enumerate(value):
                    errors.extend(validate(item, rule["items"], f"{path}[{index}]"))
            return errors

        for index, document in enumerate(documents, 1):
            errors = validate(document, schema)
            print(f"文档 {index}: {'通过' if not errors else '失败'}")
            for error in errors:
                print("  -", error)
        print("校验文档数:", len(documents))
        print("规则根类型:", schema.get("type"))
        """,
        schema=repr(variant["schema"]),
        documents=repr(variant["documents"]),
    )


def _expression(variant):
    return render(
        """
        import re

        class Parser:
            def __init__(self, text):
                self.tokens = re.findall(r"\\d+(?:\\.\\d+)?|[()+\\-*/]", text)
                self.position = 0

            def peek(self):
                return self.tokens[self.position] if self.position < len(self.tokens) else None

            def take(self):
                token = self.peek()
                self.position += 1
                return token

            def parse(self):
                value = self.expression()
                if self.position != len(self.tokens):
                    raise ValueError("多余符号: " + str(self.peek()))
                return value

            def expression(self):
                value = self.term()
                while self.peek() in ("+", "-"):
                    operator = self.take()
                    right = self.term()
                    value = value + right if operator == "+" else value - right
                return value

            def term(self):
                value = self.factor()
                while self.peek() in ("*", "/"):
                    operator = self.take()
                    right = self.factor()
                    if operator == "/" and right == 0:
                        raise ZeroDivisionError("除数为零")
                    value = value * right if operator == "*" else value / right
                return value

            def factor(self):
                token = self.take()
                if token == "(":
                    value = self.expression()
                    if self.take() != ")":
                        raise ValueError("缺少右括号")
                    return value
                if token == "-":
                    return -self.factor()
                if token is None or not re.fullmatch(r"\\d+(?:\\.\\d+)?", token):
                    raise ValueError("意外的记号: " + str(token))
                return float(token)

        expressions = __EXPRESSIONS__
        for text in expressions:
            try:
                value = Parser(text).parse()
                if value.is_integer():
                    value = int(value)
                else:
                    value = round(value, 4)
                print(f"{text:<22} = {value}")
            except Exception as error:
                print(f"{text:<22} 错误: {error}")
        print("表达式数量:", len(expressions))
        """,
        expressions=repr(variant["expressions"]),
    )


def _bloom(variant):
    return render(
        """
        import hashlib

        size = __SIZE__
        hashes = __HASHES__
        words = __WORDS__
        queries = __QUERIES__
        bits = bytearray(size)

        def positions(word):
            result = []
            for seed in range(hashes):
                digest = hashlib.sha256(f"{seed}:{word}".encode("utf-8")).digest()
                result.append(int.from_bytes(digest[:8], "big") % size)
            return result

        for word in words:
            for position in positions(word):
                bits[position] = 1
        positives = sum(1 for word in queries if all(bits[position] for position in positions(word)))
        members = sum(1 for word in queries if word in set(words) and all(bits[position] for position in positions(word)))
        print("位数组大小:", size, "哈希函数:", hashes)
        print("插入元素:", words)
        print("查询结果:")
        for word in queries:
            state = "可能存在" if all(bits[position] for position in positions(word)) else "一定不存在"
            print(f"  {word:<10} {state}")
        print("占用位:", sum(bits), f"({sum(bits) / size:.1%})")
        print("阳性查询:", positives, "其中真实成员:", members)
        print("理论误判率约:", f"{(1 - 2.718281828 ** (-hashes * len(words) / size)) ** hashes:.3%}")
        """,
        size=repr(variant["size"]),
        hashes=repr(variant["hashes"]),
        words=repr(variant["words"]),
        queries=repr(variant["queries"]),
    )


def _rate_limit(variant):
    return render(
        """
        capacity = __CAPACITY__
        refill = __REFILL__
        events = __EVENTS__
        tokens = float(capacity)
        last_time = 0.0
        allowed = 0
        rejected = 0
        print(f"桶容量={capacity} 每秒补充={refill}")
        for moment, cost, label in events:
            tokens = min(capacity, tokens + (moment - last_time) * refill)
            last_time = moment
            if cost <= tokens:
                tokens -= cost
                allowed += 1
                state = "允许"
            else:
                rejected += 1
                state = "拒绝"
            print(f"t={moment:>5.2f} {label:<10} 成本={cost:>4.1f} 余额={tokens:>5.2f} {state}")
        print(f"允许={allowed} 拒绝={rejected} 最终余额={tokens:.2f}")
        print("允许率:", f"{allowed / len(events):.1%}")
        """,
        capacity=repr(variant["capacity"]),
        refill=repr(variant["refill"]),
        events=repr(variant["events"]),
    )


def _regression(variant):
    return render(
        """
        xs = __XS__
        ys = __YS__
        scale = max(xs)
        normalized = [value / scale for value in xs]
        slope = 0.0
        intercept = 0.0
        learning_rate = 0.15
        epochs = __EPOCHS__
        for _ in range(epochs):
            gradient_slope = 0.0
            gradient_intercept = 0.0
            for x, y in zip(normalized, ys):
                prediction = slope * x + intercept
                error = prediction - y
                gradient_slope += 2 * error * x / len(xs)
                gradient_intercept += 2 * error / len(xs)
            slope -= learning_rate * gradient_slope
            intercept -= learning_rate * gradient_intercept
        predictions = [slope * x + intercept for x in normalized]
        mean = sum(ys) / len(ys)
        mse = sum((actual - predicted) ** 2 for actual, predicted in zip(ys, predictions)) / len(ys)
        variance = sum((actual - mean) ** 2 for actual in ys)
        r2 = 1 - sum((actual - predicted) ** 2 for actual, predicted in zip(ys, predictions)) / variance if variance else 1.0
        print("数据点:", list(zip(xs, ys)))
        print(f"归一化斜率={slope:.4f} 截距={intercept:.4f}")
        print(f"还原方程: y = {slope / scale:.4f} x + {intercept:.4f}")
        print(f"均方误差={mse:.4f} R²={r2:.4f}")
        for x, actual, predicted in list(zip(xs, ys, predictions))[:5]:
            print(f"  x={x:>4} 实际={actual:>6} 预测={predicted:>7.2f}")
        """,
        xs=repr(variant["xs"]),
        ys=repr(variant["ys"]),
        epochs=repr(variant["epochs"]),
    )


def _knn(variant):
    return render(
        """
        import math
        from collections import Counter

        points = __POINTS__
        queries = __QUERIES__
        k = __K__
        print("训练集:", points)
        for query in queries:
            distances = []
            for x, y, label in points:
                distance = math.hypot(query[0] - x, query[1] - y)
                distances.append((distance, label, x, y))
            nearest = sorted(distances)[:k]
            votes = Counter(label for _, label, _, _ in nearest)
            winner, count = votes.most_common(1)[0]
            confidence = count / k
            print(f"查询 {query}: 预测={winner} 置信度={confidence:.0%}")
            for distance, label, x, y in nearest:
                print(f"  {label:<8} ({x:>4},{y:>4}) 距离={distance:.2f}")
        print("K =", k)
        print("查询数:", len(queries))
        """,
        points=repr(variant["points"]),
        queries=repr(variant["queries"]),
        k=repr(variant["k"]),
    )


def _minimax(variant):
    return render(
        """
        board = list(__BOARD__)
        LINES = ((0,1,2),(3,4,5),(6,7,8),(0,3,6),(1,4,7),(2,5,8),(0,4,8),(2,4,6))

        def winner(state):
            for a, b, c in LINES:
                if state[a] != "." and state[a] == state[b] == state[c]:
                    return state[a]
            return None

        def terminal(state):
            return winner(state) is not None or "." not in state

        nodes = 0
        def search(state, player, alpha, beta):
            global nodes
            nodes += 1
            result = winner(state)
            if result == "X":
                return 1
            if result == "O":
                return -1
            if "." not in state:
                return 0
            if player == "X":
                best = -2
                for index, cell in enumerate(state):
                    if cell == ".":
                        state[index] = "X"
                        best = max(best, search(state, "O", alpha, beta))
                        state[index] = "."
                        alpha = max(alpha, best)
                        if alpha >= beta:
                            break
                return best
            best = 2
            for index, cell in enumerate(state):
                if cell == ".":
                    state[index] = "O"
                    best = min(best, search(state, "X", alpha, beta))
                    state[index] = "."
                    beta = min(beta, best)
                    if alpha >= beta:
                        break
            return best

        def show(state):
            for row in range(3):
                print("  " + " ".join(state[row * 3:(row + 1) * 3]))

        print("棋盘:")
        show(board)
        existing = winner(board)
        if existing:
            print("已有胜者:", existing)
        elif "." not in board:
            print("平局")
        else:
            best_score = -2
            best_move = None
            for index, cell in enumerate(board):
                if cell != ".":
                    continue
                board[index] = "X"
                score = search(board, "O", -2, 2)
                board[index] = "."
                print(f"落子 {index}: 评分 {score}")
                if score > best_score:
                    best_score = score
                    best_move = index
            print("最佳落子:", best_move, "评分:", best_score)
            board[best_move] = "X"
            print("落子后:")
            show(board)
            print("搜索节点:", nodes)
        print("局面字符串:", "".join(board))
        """,
        board=repr(variant["board"]),
    )


COMPLEX_FAMILIES = [
    {
        "slug": "floyd-warshall",
        "title": "全源最短路：{topic}",
        "desc": "用 Floyd–Warshall 计算{topic}中任意两个节点的最短距离，输出距离矩阵与图直径。",
        "tags": ["graphs", "shortest-path"],
        "build": _floyd,
        "variants": [
            {"slug": "cities", "topic": "城市网络", "edges": [("A", "B", 4), ("A", "C", 2), ("B", "C", 1), ("B", "D", 5), ("C", "D", 8), ("C", "E", 10), ("D", "E", 2)]},
            {"slug": "metro", "topic": "地铁换乘", "edges": [("北站", "中心", 6), ("中心", "东站", 4), ("东站", "机场", 9), ("北站", "西站", 7), ("西站", "中心", 3), ("西站", "南站", 5), ("南站", "机场", 6)]},
            {"slug": "routers", "topic": "路由拓扑", "edges": [("R1", "R2", 1), ("R2", "R3", 2), ("R1", "R4", 4), ("R4", "R5", 1), ("R5", "R3", 3), ("R2", "R5", 7)]},
            {"slug": "islands", "topic": "海岛航线", "edges": [("A岛", "B岛", 12), ("B岛", "C岛", 8), ("A岛", "C岛", 25), ("C岛", "D岛", 5), ("D岛", "E岛", 9), ("B岛", "E岛", 30)]},
            {"slug": "warehouse", "topic": "仓库通道", "edges": [("收货", "A区", 30), ("A区", "B区", 20), ("B区", "发货", 15), ("收货", "C区", 45), ("C区", "发货", 10), ("A区", "C区", 25)]},
            {"slug": "stages", "topic": "项目阶段", "edges": [("启动", "设计", 5), ("设计", "开发", 12), ("开发", "测试", 6), ("测试", "上线", 3), ("启动", "采购", 4), ("采购", "测试", 9)]},
            {"slug": "friends", "topic": "社交距离", "edges": [("Ann", "Ben", 1), ("Ben", "Cara", 1), ("Cara", "Dan", 2), ("Dan", "Eve", 1), ("Ann", "Eve", 6), ("Ben", "Eve", 4)]},
            {"slug": "sensors", "topic": "传感网络", "edges": [("S1", "S2", 2), ("S2", "S3", 3), ("S3", "S4", 1), ("S1", "S4", 9), ("S2", "S5", 4), ("S5", "S4", 2)]},
            {"slug": "rail", "topic": "铁路站点", "edges": [("西", "中", 8), ("中", "东", 7), ("东", "南", 4), ("南", "中", 5), ("西", "北", 6), ("北", "东", 12), ("北", "南", 9)]},
            {"slug": "grid", "topic": "网格道路", "edges": [("0,0", "0,1", 1), ("0,1", "0,2", 1), ("1,0", "1,1", 1), ("1,1", "1,2", 1), ("0,0", "1,0", 1), ("0,1", "1,1", 1), ("0,2", "1,2", 1), ("2,0", "1,0", 2), ("2,1", "1,1", 2), ("2,2", "1,2", 2)]},
            {"slug": "supply", "topic": "供应链路", "edges": [("工厂", "仓库A", 10), ("工厂", "仓库B", 14), ("仓库A", "门店1", 6), ("仓库A", "门店2", 8), ("仓库B", "门店2", 3), ("仓库B", "门店3", 9), ("门店1", "门店3", 15)]},
        ],
    },
    {
        "slug": "kruskal-mst",
        "title": "最小生成树：{topic}",
        "desc": "用 Kruskal 与并查集为{topic}选择总权重最小的连通方案，并逐条输出选中的边。",
        "tags": ["graphs", "mst"],
        "build": _kruskal,
        "variants": [
            {"slug": "villages", "topic": "村庄修路", "edges": [(4, "A", "B"), (8, "A", "C"), (1, "B", "C"), (6, "B", "D"), (5, "C", "D"), (9, "D", "E"), (2, "C", "E")]},
            {"slug": "datacenter", "topic": "机房布线", "edges": [(2, "R1", "R2"), (3, "R2", "R3"), (1, "R1", "R4"), (5, "R4", "R5"), (4, "R5", "R3"), (7, "R2", "R5")]},
            {"slug": "garden", "topic": "花园水管", "edges": [(5, "水井", "A"), (3, "A", "B"), (4, "B", "C"), (6, "C", "D"), (2, "A", "C"), (8, "D", "水井")]},
            {"slug": "campus", "topic": "校园网络", "edges": [(10, "图书馆", "教学楼"), (6, "教学楼", "宿舍"), (4, "宿舍", "食堂"), (7, "食堂", "图书馆"), (3, "宿舍", "体育馆"), (9, "体育馆", "图书馆")]},
            {"slug": "power", "topic": "电力线路", "edges": [(12, "电站", "北区"), (8, "北区", "东区"), (5, "东区", "南区"), (7, "南区", "西区"), (6, "西区", "北区"), (11, "电站", "南区")]},
            {"slug": "islands", "topic": "岛屿桥梁", "edges": [(15, "A", "B"), (9, "B", "C"), (4, "C", "D"), (11, "A", "D"), (7, "B", "D"), (20, "D", "E"), (6, "C", "E")]},
            {"slug": "pipes", "topic": "管道连接", "edges": [(2, "P1", "P2"), (2, "P2", "P3"), (9, "P1", "P4"), (4, "P4", "P5"), (1, "P5", "P3"), (5, "P2", "P5")]},
            {"slug": "trails", "topic": "步道规划", "edges": [(3, "入口", "观景台"), (7, "观景台", "瀑布"), (4, "瀑布", "营地"), (5, "营地", "出口"), (2, "入口", "营地"), (8, "观景台", "出口")]},
            {"slug": "modules", "topic": "模块依赖", "edges": [(1, "core", "utils"), (2, "utils", "api"), (2, "api", "web"), (5, "core", "web"), (3, "utils", "db"), (4, "db", "api")]},
            {"slug": "cities", "topic": "城市光缆", "edges": [(8, "北京", "天津"), (4, "天津", "济南"), (6, "济南", "南京"), (3, "南京", "上海"), (9, "上海", "杭州"), (5, "南京", "杭州"), (14, "北京", "上海")]},
            {"slug": "sensors", "topic": "传感器组网", "edges": [(2, "S1", "S2"), (1, "S2", "S3"), (5, "S3", "S4"), (8, "S1", "S4"), (3, "S2", "S5"), (4, "S5", "S4"), (6, "S5", "S6"), (2, "S4", "S6")]},
        ],
    },
    {
        "slug": "edmonds-karp",
        "title": "最大流：{topic}",
        "desc": "用 Edmonds–Karp 增广路算法计算{topic}从源点到汇点的最大流，并输出每条增广路。",
        "tags": ["graphs", "max-flow"],
        "build": _max_flow,
        "variants": [
            {"slug": "network", "topic": "经典网络", "edges": [("S", "A", 16), ("S", "B", 13), ("A", "B", 10), ("B", "A", 4), ("A", "C", 12), ("B", "D", 14), ("C", "B", 9), ("D", "C", 7), ("C", "T", 20), ("D", "T", 4)], "source": "S", "sink": "T"},
            {"slug": "water", "topic": "水管网络", "edges": [("水源", "A", 12), ("水源", "B", 9), ("A", "B", 4), ("A", "C", 8), ("B", "C", 6), ("B", "D", 10), ("C", "水塔", 15), ("D", "水塔", 7)], "source": "水源", "sink": "水塔"},
            {"slug": "logistics", "topic": "物流分拨", "edges": [("工厂", "仓A", 20), ("工厂", "仓B", 15), ("仓A", "门店1", 12), ("仓A", "门店2", 8), ("仓B", "门店2", 10), ("仓B", "门店3", 14), ("门店1", "客户", 5), ("门店2", "客户", 15), ("门店3", "客户", 10)], "source": "工厂", "sink": "客户"},
            {"slug": "dataflow", "topic": "数据流水线", "edges": [("输入", "清洗", 30), ("清洗", "校验", 20), ("校验", "存储", 25), ("清洗", "缓存", 10), ("缓存", "存储", 15), ("存储", "输出", 40)], "source": "输入", "sink": "输出"},
            {"slug": "grid", "topic": "网格网络", "edges": [("S", "A", 5), ("S", "B", 5), ("A", "C", 6), ("A", "D", 2), ("B", "D", 4), ("C", "T", 5), ("D", "T", 5), ("C", "D", 3)], "source": "S", "sink": "T"},
            {"slug": "team", "topic": "任务分配", "edges": [("经理", "甲", 10), ("经理", "乙", 10), ("经理", "丙", 10), ("甲", "任务1", 6), ("甲", "任务2", 5), ("乙", "任务2", 6), ("乙", "任务3", 8), ("丙", "任务1", 4), ("丙", "任务3", 7), ("任务1", "完成", 10), ("任务2", "完成", 10), ("任务3", "完成", 12)], "source": "经理", "sink": "完成"},
            {"slug": "traffic", "topic": "路口流量", "edges": [("入口", "A", 18), ("入口", "B", 14), ("A", "C", 10), ("A", "D", 6), ("B", "D", 12), ("B", "E", 8), ("C", "出口", 9), ("D", "出口", 15), ("E", "出口", 7)], "source": "入口", "sink": "出口"},
            {"slug": "cooling", "topic": "冷却回路", "edges": [("泵", "阀1", 15), ("泵", "阀2", 15), ("阀1", "换热器", 10), ("阀2", "换热器", 8), ("阀2", "旁路", 5), ("旁路", "换热器", 6), ("换热器", "回流", 18)], "source": "泵", "sink": "回流"},
            {"slug": "tickets", "topic": "票务系统", "edges": [("用户", "网关", 25), ("网关", "订单", 15), ("网关", "查询", 10), ("订单", "库存", 12), ("查询", "库存", 8), ("库存", "支付", 10), ("支付", "完成", 18)], "source": "用户", "sink": "完成"},
            {"slug": "power", "topic": "电力调度", "edges": [("电站", "北站", 40), ("电站", "南站", 30), ("北站", "城区", 25), ("北站", "工业", 20), ("南站", "城区", 15), ("南站", "工业", 22), ("城区", "负载", 35), ("工业", "负载", 30)], "source": "电站", "sink": "负载"},
            {"slug": "pipeline", "topic": "流水线缓存", "edges": [("生产者", "队列A", 14), ("生产者", "队列B", 10), ("队列A", "处理1", 9), ("队列A", "处理2", 7), ("队列B", "处理2", 8), ("队列B", "处理3", 6), ("处理1", "消费者", 8), ("处理2", "消费者", 13), ("处理3", "消费者", 7)], "source": "生产者", "sink": "消费者"},
        ],
    },
    {
        "slug": "n-queens",
        "title": "N 皇后：{topic}",
        "desc": "用回溯法统计{topic}的全部合法摆法，输出解的总数并打印第一个棋盘布局。",
        "tags": ["backtracking", "algorithms"],
        "build": _nqueens,
        "variants": [
            {"slug": "n4", "topic": "四皇后", "size": 4},
            {"slug": "n5", "topic": "五皇后", "size": 5},
            {"slug": "n6", "topic": "六皇后", "size": 6},
            {"slug": "n7", "topic": "七皇后", "size": 7},
            {"slug": "n8", "topic": "经典八皇后", "size": 8},
            {"slug": "n9", "topic": "九皇后", "size": 9},
            {"slug": "n10", "topic": "十皇后", "size": 10},
            {"slug": "n11", "topic": "十一皇后", "size": 11},
            {"slug": "n12", "topic": "十二皇后", "size": 12},
            {"slug": "n13", "topic": "十三皇后", "size": 13},
            {"slug": "n14", "topic": "十四皇后", "size": 14},
        ],
    },
    {
        "slug": "sudoku-solver",
        "title": "数独求解：{topic}",
        "desc": "用行列宫约束与回溯求解{topic}，先打印题目，再打印完整答案与空格数量。",
        "tags": ["backtracking", "puzzles"],
        "build": _sudoku,
        "variants": [
            {"slug": "easy", "topic": "入门题", "puzzle": _sudoku_with_blanks([0, 2, 4, 6, 8, 10, 14, 16, 18, 20, 24, 27, 29, 31, 33, 35, 37, 40])},
            {"slug": "medium", "topic": "中级题", "puzzle": _sudoku_with_blanks([1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 28, 30, 32, 34, 36, 38, 41, 43, 45])},
            {"slug": "hard", "topic": "高级题", "puzzle": _sudoku_with_blanks([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40])},
            {"slug": "center", "topic": "中心空格", "puzzle": _sudoku_with_blanks([30, 31, 32, 39, 40, 41, 48, 49, 50, 3, 12, 21, 5, 14, 23, 7, 16, 25, 57, 66, 75, 59, 68, 77])},
            {"slug": "corners", "topic": "四角挖空", "puzzle": _sudoku_with_blanks([0, 1, 9, 10, 7, 8, 16, 17, 72, 73, 81 - 18, 81 - 17, 81 - 9, 81 - 8, 81 - 1, 81 - 2])},
            {"slug": "diagonal", "topic": "对角空格", "puzzle": _sudoku_with_blanks([0, 10, 20, 30, 40, 50, 60, 70, 80, 3, 13, 23, 33, 43, 53, 63, 73, 5, 15, 25, 35, 45, 55, 65, 75])},
            {"slug": "bands", "topic": "横带空格", "puzzle": _sudoku_with_blanks([0, 1, 2, 3, 4, 5, 6, 7, 8, 36, 37, 38, 39, 40, 41, 42, 43, 44, 72, 73, 74, 75, 76, 77, 78, 79, 80, 9, 18, 27])},
            {"slug": "stacks", "topic": "竖带空格", "puzzle": _sudoku_with_blanks([0, 9, 18, 27, 36, 45, 54, 63, 72, 3, 12, 21, 30, 39, 48, 57, 66, 75, 6, 15, 24, 33, 42, 51, 60, 69, 78])},
            {"slug": "checker", "topic": "棋盘空格", "puzzle": _sudoku_with_blanks([index for index in range(81) if (index // 9 + index % 9) % 2 == 0 and index % 3 != 0])},
            {"slug": "sparse", "topic": "稀疏线索", "puzzle": _sudoku_with_blanks([index for index in range(81) if index % 5 == 0 and index % 7 != 0])},
            {"slug": "dense", "topic": "密集线索", "puzzle": _sudoku_with_blanks([0, 4, 8, 13, 18, 22, 27, 31, 36, 40, 44, 49, 54, 58, 63, 67, 72, 76, 80])},
        ],
    },
    {
        "slug": "game-of-life",
        "title": "生命游戏：{topic}",
        "desc": "在二维网格上模拟{topic}的康威生命游戏，逐代打印棋盘、人口与最终稳定状态。",
        "tags": ["simulation", "grids"],
        "build": _life,
        "variants": [
            {"slug": "blinker", "topic": "闪烁器", "cells": [[3, 3], [3, 4], [3, 5]], "rows": 7, "columns": 8, "generations": 4},
            {"slug": "block", "topic": "静物方块", "cells": [[2, 2], [2, 3], [3, 2], [3, 3]], "rows": 6, "columns": 6, "generations": 3},
            {"slug": "glider", "topic": "滑翔机", "cells": [[1, 2], [2, 3], [3, 1], [3, 2], [3, 3]], "rows": 8, "columns": 8, "generations": 4},
            {"slug": "toad", "topic": "蟾蜍", "cells": [[3, 3], [3, 4], [3, 5], [4, 2], [4, 3], [4, 4]], "rows": 8, "columns": 8, "generations": 4},
            {"slug": "beacon", "topic": "信标", "cells": [[2, 2], [2, 3], [3, 2], [4, 5], [5, 4], [5, 5]], "rows": 8, "columns": 8, "generations": 4},
            {"slug": "pulsar", "topic": "脉冲星", "cells": [[2, 4], [2, 5], [2, 6], [4, 2], [5, 2], [6, 2], [4, 8], [5, 8], [6, 8], [8, 4], [8, 5], [8, 6]], "rows": 11, "columns": 11, "generations": 3},
            {"slug": "traffic", "topic": "交通流", "cells": [[4, 1], [4, 2], [4, 3], [4, 5], [4, 6], [4, 7]], "rows": 9, "columns": 10, "generations": 5},
            {"slug": "spaceship", "topic": "轻型飞船", "cells": [[2, 1], [2, 4], [3, 5], [4, 1], [4, 5], [5, 2], [5, 3], [5, 4], [5, 5]], "rows": 9, "columns": 9, "generations": 4},
            {"slug": "oscillator", "topic": "振荡器", "cells": [[3, 1], [3, 3], [4, 5], [5, 3], [5, 5], [6, 1], [6, 5]], "rows": 10, "columns": 8, "generations": 5},
            {"slug": "random", "topic": "稀疏群落", "cells": [[1, 1], [1, 4], [2, 2], [2, 5], [3, 1], [3, 3], [4, 6], [5, 2], [5, 4], [6, 1], [6, 6]], "rows": 8, "columns": 8, "generations": 4},
            {"slug": "acorn", "topic": "橡果图案", "cells": [[3, 4], [4, 6], [5, 3], [5, 4], [5, 7], [5, 8], [5, 9]], "rows": 10, "columns": 14, "generations": 4},
        ],
    },
    {
        "slug": "markov-text",
        "title": "马尔可夫文本：{topic}",
        "desc": "从{topic}中学习词级转移概率，用固定随机种子生成新句子，并展示部分转移表。",
        "tags": ["text", "markov"],
        "build": _markov,
        "variants": [
            {"slug": "code", "topic": "代码格言", "text": "small steps make clean code and clean code makes happy teams while happy teams ship good software", "seed": 3, "steps": 12},
            {"slug": "garden", "topic": "花园笔记", "text": "the garden grows when the soil is warm and the rain is gentle while the gardener waits and watches", "seed": 7, "steps": 14},
            {"slug": "travel", "topic": "旅行随笔", "text": "the train leaves early and the city wakes slowly while coffee smells warm and the streets stay quiet", "seed": 11, "steps": 13},
            {"slug": "study", "topic": "学习计划", "text": "read one page then write one test and run the test before you read the next page and write again", "seed": 17, "steps": 15},
            {"slug": "kitchen", "topic": "厨房记录", "text": "warm the pan add the oil and cook the onions slowly then add the tomatoes and taste the sauce", "seed": 23, "steps": 12},
            {"slug": "release", "topic": "发布公告", "text": "the release adds new fonts and a faster editor while the library grows with fresh examples and tests", "seed": 29, "steps": 14},
            {"slug": "ocean", "topic": "海边散步", "text": "the waves move slowly over the sand and the wind carries salt while the sun sinks behind the water", "seed": 37, "steps": 13},
            {"slug": "music", "topic": "音乐片段", "text": "the melody rises then falls and the rhythm returns while the bass holds the room together and the drums answer", "seed": 41, "steps": 15},
            {"slug": "science", "topic": "实验记录", "text": "heat the sample slowly and record the color then cool the sample and measure the weight before the final test", "seed": 43, "steps": 16},
            {"slug": "city", "topic": "城市清晨", "text": "the buses start early and the shops open slowly while the streets fill with people and the day begins", "seed": 47, "steps": 14},
            {"slug": "project", "topic": "项目复盘", "text": "we planned the work then built the core and tested the edges before we shipped the release to the users", "seed": 53, "steps": 15},
        ],
    },
    {
        "slug": "lzw-codec",
        "title": "LZW 压缩：{topic}",
        "desc": "对{topic}实现 LZW 编码与解码，输出码流、字典大小和压缩比，并验证无损还原。",
        "tags": ["compression", "algorithms"],
        "build": _lzw,
        "variants": [
            {"slug": "repeat", "topic": "重复文本", "text": "TOBEORNOTTOBEORTOBEORNOT"},
            {"slug": "pattern", "topic": "周期模式", "text": "ABABABABABABABABABAB"},
            {"slug": "sentence", "topic": "英文短句", "text": "the quick brown fox jumps over the lazy dog"},
            {"slug": "python", "topic": "技术短语", "text": "python runs in the browser and the browser runs python"},
            {"slug": "dna", "topic": "DNA 片段", "text": "ATGCGTACGTTAGCGTACGTACGTAGCTAGCTAGC"},
            {"slug": "numbers", "topic": "数字串", "text": "123451234512345678901234567890"},
            {"slug": "words", "topic": "重复单词", "text": "data data code code data data code code test test"},
            {"slug": "binary", "topic": "二进制文本", "text": "010101010101010110101010101010101010"},
            {"slug": "poem", "topic": "短诗句", "text": "roses are red violets are blue sugar is sweet and so are you"},
            {"slug": "mixed", "topic": "混合字符", "text": "AABBAABBAACCAACCAABBCC"},
            {"slug": "long", "topic": "长重复串", "text": "COMPRESSCOMPRESSCOMPRESSCOMPRESSCOMPRESS"},
        ],
    },
    {
        "slug": "json-schema",
        "title": "JSON 规则校验：{topic}",
        "desc": "实现精简版 JSON Schema 校验器，检查{topic}的类型、必填字段、范围、长度与数组元素。",
        "tags": ["json", "validation"],
        "build": _schema,
        "variants": [
            {"slug": "user", "topic": "用户资料", "schema": {"type": "object", "required": ["name", "age"], "properties": {"name": {"type": "string", "minLength": 2, "maxLength": 20}, "age": {"type": "integer", "minimum": 0, "maximum": 150}}}, "documents": [{"name": "Luna", "age": 29}, {"name": "A", "age": 200}, {"age": 18}]},
            {"slug": "product", "topic": "商品记录", "schema": {"type": "object", "required": ["sku", "price", "stock"], "properties": {"sku": {"type": "string", "minLength": 3}, "price": {"type": "number", "minimum": 0}, "stock": {"type": "integer", "minimum": 0}}}, "documents": [{"sku": "A-101", "price": 19.9, "stock": 12}, {"sku": "X", "price": -1, "stock": 2}, {"sku": "B-202", "price": 5, "stock": "many"}]},
            {"slug": "api", "topic": "接口响应", "schema": {"type": "object", "required": ["status", "data"], "properties": {"status": {"type": "integer", "minimum": 200, "maximum": 599}, "data": {"type": "array", "items": {"type": "number"}}}}, "documents": [{"status": 200, "data": [1, 2, 3]}, {"status": 99, "data": [1, "x"]}, {"data": []}]},
            {"slug": "event", "topic": "事件消息", "schema": {"type": "object", "required": ["type", "payload"], "properties": {"type": {"type": "string", "minLength": 3}, "payload": {"type": "object", "required": ["id"]}}}, "documents": [{"type": "click", "payload": {"id": 7}}, {"type": "x", "payload": {}}, {"payload": {"id": 1}}]},
            {"slug": "scores", "topic": "成绩数组", "schema": {"type": "array", "items": {"type": "integer", "minimum": 0, "maximum": 100}}, "documents": [[90, 85, 100], [90, 120, -5], [70, 80, 90.5]]},
            {"slug": "config", "topic": "应用配置", "schema": {"type": "object", "required": ["port", "debug"], "properties": {"port": {"type": "integer", "minimum": 1, "maximum": 65535}, "debug": {"type": "boolean"}}}, "documents": [{"port": 8080, "debug": False}, {"port": 70000, "debug": True}, {"port": "8080", "debug": 0}]},
            {"slug": "order", "topic": "订单对象", "schema": {"type": "object", "required": ["id", "items"], "properties": {"id": {"type": "integer", "minimum": 1}, "items": {"type": "array", "items": {"type": "object", "required": ["name", "qty"], "properties": {"name": {"type": "string"}, "qty": {"type": "integer", "minimum": 1}}}}}}, "documents": [{"id": 1, "items": [{"name": "pen", "qty": 2}]}, {"id": 0, "items": [{"name": "pen", "qty": 0}]}, {"id": 2, "items": []}]},
            {"slug": "profile", "topic": "公开档案", "schema": {"type": "object", "required": ["username", "links"], "properties": {"username": {"type": "string", "minLength": 3, "maxLength": 16}, "links": {"type": "array", "items": {"type": "string", "minLength": 8}}}}, "documents": [{"username": "luna", "links": ["https://x.dev"]}, {"username": "ab", "links": ["short"]}, {"username": "mira", "links": ["https://ok.dev", 3]}]},
            {"slug": "metrics", "topic": "监控指标", "schema": {"type": "object", "required": ["cpu", "memory"], "properties": {"cpu": {"type": "number", "minimum": 0, "maximum": 100}, "memory": {"type": "object", "required": ["used", "total"], "properties": {"used": {"type": "number", "minimum": 0}, "total": {"type": "number", "minimum": 0}}}}}, "documents": [{"cpu": 12.5, "memory": {"used": 256, "total": 1024}}, {"cpu": 120, "memory": {"used": 256}}, {"cpu": 40, "memory": {"used": 100, "total": 200}}]},
            {"slug": "articles", "topic": "文章列表", "schema": {"type": "array", "items": {"type": "object", "required": ["title", "tags"], "properties": {"title": {"type": "string", "minLength": 2, "maxLength": 40}, "tags": {"type": "array", "items": {"type": "string", "minLength": 2}}}}}, "documents": [[{"title": "Hello", "tags": ["news"]}], [{"title": "A", "tags": ["x"]}], [{"title": "Python", "tags": ["code", 7]}]]},
            {"slug": "nested", "topic": "嵌套结构", "schema": {"type": "object", "required": ["user", "roles"], "properties": {"user": {"type": "object", "required": ["name"], "properties": {"name": {"type": "string", "minLength": 1}}}, "roles": {"type": "array", "items": {"type": "string", "minLength": 2}}}}, "documents": [{"user": {"name": "Ari"}, "roles": ["admin", "editor"]}, {"user": {}, "roles": ["x"]}, {"user": {"name": "Sam"}, "roles": "admin"}]},
        ],
    },
    {
        "slug": "expression-parser",
        "title": "表达式解析：{topic}",
        "desc": "用词法分析与递归下降解析{topic}的算术表达式，正确处理括号、优先级、负数与除零。",
        "tags": ["parsing", "algorithms"],
        "build": _expression,
        "variants": [
            {"slug": "basic", "topic": "基础运算", "expressions": ["1 + 2 * 3", "(1 + 2) * 3", "10 / 4", "2 * (3 + 4) - 5"]},
            {"slug": "negative", "topic": "负数运算", "expressions": ["-3 + 5", "-(2 + 3)", "-2 * -4", "8 / -2 + 1"]},
            {"slug": "nested", "topic": "嵌套括号", "expressions": ["((1 + 2) * (3 + 4))", "2 * (3 + (4 - 1))", "100 / (5 * (2 + 2))"]},
            {"slug": "decimal", "topic": "小数运算", "expressions": ["1.5 + 2.25", "3.5 * 2", "7.5 / 2.5", "0.1 + 0.2"]},
            {"slug": "division", "topic": "除法边界", "expressions": ["10 / 0", "0 / 5", "5 / 2", "1 / 3"]},
            {"slug": "precedence", "topic": "优先级", "expressions": ["2 + 3 * 4 - 5", "20 / 4 + 3 * 2", "2 * 3 + 4 * 5", "100 - 20 / 5"]},
            {"slug": "spaces", "topic": "空格变体", "expressions": ["  7+ 8 ", "9 * ( 2 + 3 )", " ( 4 - 1 ) * 6", "5-(1+1)"]},
            {"slug": "errors", "topic": "错误输入", "expressions": ["1 + ", "(2 + 3", "4 * * 5", "abc + 1"]},
            {"slug": "chain", "topic": "连续运算", "expressions": ["1 + 2 + 3 + 4 + 5", "100 - 10 - 20 - 30", "2 * 3 * 4 * 5", "64 / 4 / 2"]},
            {"slug": "mixed", "topic": "混合表达式", "expressions": ["(8 + 2) * (7 - 3)", "-(5 * 6) + 40", "(18 / 3) * (4 + 1)", "99 / (10 - 1)"]},
            {"slug": "fractions", "topic": "分数近似", "expressions": ["1 / 7", "22 / 7", "355 / 113", "(1 + 1) / 3"]},
        ],
    },
    {
        "slug": "bloom-filter",
        "title": "布隆过滤器：{topic}",
        "desc": "为{topic}构建布隆过滤器，用多组 SHA-256 哈希置位，并检查查询词与理论误判率。",
        "tags": ["hashing", "probabilistic"],
        "build": _bloom,
        "variants": [
            {"slug": "words", "topic": "英文单词", "size": 64, "hashes": 3, "words": ["apple", "banana", "cherry", "dragonfruit"], "queries": ["apple", "banana", "grape", "kiwi"]},
            {"slug": "emails", "topic": "邮箱地址", "size": 96, "hashes": 4, "words": ["a@x.dev", "b@y.dev", "c@z.dev"], "queries": ["a@x.dev", "d@x.dev", "e@y.dev"]},
            {"slug": "usernames", "topic": "用户名", "size": 80, "hashes": 3, "words": ["luna", "mira", "sam", "ari"], "queries": ["luna", "alex", "sam", "zoe"]},
            {"slug": "urls", "topic": "网址", "size": 128, "hashes": 5, "words": ["https://a.dev", "https://b.dev", "https://c.dev"], "queries": ["https://a.dev", "https://x.dev", "https://d.dev"]},
            {"slug": "codes", "topic": "优惠码", "size": 72, "hashes": 3, "words": ["WELCOME10", "SPRING20", "FREESHIP"], "queries": ["WELCOME10", "SUMMER30", "FREESHIP"]},
            {"slug": "files", "topic": "文件名", "size": 112, "hashes": 4, "words": ["report.pdf", "notes.txt", "image.png"], "queries": ["report.pdf", "draft.pdf", "image.png"]},
            {"slug": "cities", "topic": "城市名", "size": 88, "hashes": 3, "words": ["Beijing", "Shanghai", "Hangzhou", "Shenzhen"], "queries": ["Beijing", "Chengdu", "Shenzhen"]},
            {"slug": "tokens", "topic": "会话令牌", "size": 160, "hashes": 5, "words": ["tok-a1", "tok-b2", "tok-c3"], "queries": ["tok-a1", "tok-x9", "tok-c3"]},
            {"slug": "products", "topic": "商品编号", "size": 104, "hashes": 4, "words": ["SKU-100", "SKU-205", "SKU-330"], "queries": ["SKU-100", "SKU-999", "SKU-330"]},
            {"slug": "domains", "topic": "域名", "size": 120, "hashes": 3, "words": ["alpha.com", "beta.org", "gamma.net"], "queries": ["alpha.com", "delta.com", "gamma.net"]},
            {"slug": "hashes", "topic": "短哈希", "size": 144, "hashes": 4, "words": ["9f2a", "1c7d", "ab30", "44fe"], "queries": ["9f2a", "0000", "44fe"]},
        ],
    },
    {
        "slug": "token-bucket",
        "title": "令牌桶限流：{topic}",
        "desc": "用令牌桶模拟{topic}的请求配额，按时间补充令牌、扣减成本，并统计允许与拒绝次数。",
        "tags": ["simulation", "rate-limit"],
        "build": _rate_limit,
        "variants": [
            {"slug": "api", "topic": "API 请求", "capacity": 5.0, "refill": 1.0, "events": [(0.0, 1.0, "查询"), (0.2, 1.0, "查询"), (0.4, 1.0, "查询"), (0.6, 1.0, "查询"), (0.8, 1.0, "查询"), (1.0, 1.0, "查询"), (1.4, 2.0, "批量"), (2.0, 1.0, "查询")]},
            {"slug": "login", "topic": "登录尝试", "capacity": 3.0, "refill": 0.5, "events": [(0.0, 1.0, "登录"), (0.5, 1.0, "登录"), (1.0, 1.0, "登录"), (1.5, 1.0, "登录"), (3.0, 1.0, "登录")]},
            {"slug": "upload", "topic": "文件上传", "capacity": 10.0, "refill": 2.0, "events": [(0.0, 5.0, "上传"), (0.5, 5.0, "上传"), (1.0, 5.0, "上传"), (2.0, 4.0, "上传"), (4.0, 6.0, "上传")]},
            {"slug": "sms", "topic": "短信发送", "capacity": 4.0, "refill": 0.25, "events": [(0.0, 1.0, "短信"), (0.1, 1.0, "短信"), (0.2, 1.0, "短信"), (0.3, 1.0, "短信"), (0.4, 1.0, "短信"), (4.0, 1.0, "短信")]},
            {"slug": "search", "topic": "搜索请求", "capacity": 8.0, "refill": 4.0, "events": [(0.0, 2.0, "搜索"), (0.5, 2.0, "搜索"), (1.0, 2.0, "搜索"), (1.5, 4.0, "聚合"), (2.0, 3.0, "搜索")]},
            {"slug": "webhook", "topic": "Webhook 推送", "capacity": 6.0, "refill": 1.5, "events": [(0.0, 2.0, "推送"), (0.3, 2.0, "推送"), (0.6, 2.0, "推送"), (1.0, 2.0, "推送"), (2.0, 3.0, "重试")]},
            {"slug": "database", "topic": "数据库写入", "capacity": 12.0, "refill": 3.0, "events": [(0.0, 4.0, "写入"), (0.2, 4.0, "写入"), (0.4, 4.0, "写入"), (0.6, 4.0, "写入"), (1.0, 6.0, "批写"), (2.0, 5.0, "写入")]},
            {"slug": "video", "topic": "视频转码", "capacity": 2.0, "refill": 0.1, "events": [(0.0, 1.0, "转码"), (0.5, 1.0, "转码"), (1.0, 1.0, "转码"), (10.0, 1.0, "转码")]},
            {"slug": "payment", "topic": "支付请求", "capacity": 3.0, "refill": 0.2, "events": [(0.0, 1.0, "支付"), (0.5, 1.0, "支付"), (1.0, 1.0, "支付"), (1.5, 1.0, "支付"), (5.0, 1.0, "支付"), (10.0, 1.0, "支付")]},
            {"slug": "metrics", "topic": "指标上报", "capacity": 20.0, "refill": 5.0, "events": [(0.0, 5.0, "上报"), (0.2, 5.0, "上报"), (0.4, 5.0, "上报"), (0.6, 5.0, "上报"), (1.2, 10.0, "汇总"), (2.0, 5.0, "上报")]},
            {"slug": "gateway", "topic": "网关转发", "capacity": 7.0, "refill": 1.0, "events": [(0.0, 1.0, "请求"), (0.0, 1.0, "请求"), (0.0, 1.0, "请求"), (0.0, 1.0, "请求"), (0.0, 1.0, "请求"), (0.0, 1.0, "请求"), (0.0, 1.0, "请求"), (1.0, 2.0, "重放")]},
        ],
    },
    {
        "slug": "gradient-descent",
        "title": "梯度下降回归：{topic}",
        "desc": "从零实现单变量线性回归，用梯度下降拟合{topic}，输出归一化参数、均方误差与 R²。",
        "tags": ["machine-learning", "regression"],
        "build": _regression,
        "variants": [
            {"slug": "linear", "topic": "线性样本", "xs": [1, 2, 3, 4, 5, 6], "ys": [3, 5, 7, 9, 11, 13], "epochs": 500},
            {"slug": "noisy", "topic": "带噪数据", "xs": [1, 2, 3, 4, 5, 6], "ys": [2.8, 5.4, 6.9, 9.3, 10.8, 13.1], "epochs": 600},
            {"slug": "prices", "topic": "面积与房价", "xs": [40, 60, 80, 100, 120], "ys": [180, 240, 300, 360, 420], "epochs": 700},
            {"slug": "study", "topic": "学习时长", "xs": [1, 2, 3, 4, 5, 6, 7], "ys": [55, 60, 68, 72, 79, 85, 91], "epochs": 700},
            {"slug": "temperature", "topic": "温度与销量", "xs": [10, 15, 20, 25, 30, 35], "ys": [120, 150, 180, 220, 260, 300], "epochs": 600},
            {"slug": "distance", "topic": "距离与时间", "xs": [1, 3, 5, 8, 10, 12], "ys": [8, 18, 27, 42, 51, 63], "epochs": 800},
            {"slug": "dose", "topic": "剂量与反应", "xs": [2, 4, 6, 8, 10], "ys": [12, 18, 25, 31, 38], "epochs": 800},
            {"slug": "ads", "topic": "广告与访问", "xs": [5, 10, 15, 20, 25, 30], "ys": [100, 180, 250, 330, 410, 470], "epochs": 700},
            {"slug": "sleep", "topic": "睡眠与专注", "xs": [4, 5, 6, 7, 8, 9], "ys": [45, 52, 61, 70, 76, 81], "epochs": 600},
            {"slug": "rain", "topic": "降雨与水位", "xs": [0, 2, 4, 6, 8, 10], "ys": [20, 24, 29, 33, 38, 42], "epochs": 600},
            {"slug": "inverse", "topic": "非线性样本", "xs": [1, 2, 3, 4, 5, 6, 7], "ys": [18, 15, 13, 10, 8, 6, 4], "epochs": 700},
        ],
    },
    {
        "slug": "knn-classifier",
        "title": "KNN 分类：{topic}",
        "desc": "实现 K 近邻分类器，为{topic}的训练点计算欧氏距离、多数投票，并输出置信度。",
        "tags": ["machine-learning", "classification"],
        "build": _knn,
        "variants": [
            {"slug": "fruit", "topic": "水果分类", "points": [[1, 1, "苹果"], [2, 2, "苹果"], [3, 3, "苹果"], [6, 6, "橙子"], [7, 7, "橙子"], [8, 8, "橙子"]], "queries": [[2.5, 2.5], [6.5, 6.2]], "k": 3},
            {"slug": "two-class", "topic": "二分类", "points": [[1, 2, "A"], [2, 3, "A"], [3, 2, "A"], [6, 5, "B"], [7, 6, "B"], [8, 7, "B"]], "queries": [[3, 3], [7, 7]], "k": 3},
            {"slug": "iris", "topic": "鸢尾花", "points": [[1.2, 3.1, "setosa"], [1.5, 3.5, "setosa"], [4.5, 1.2, "versicolor"], [4.9, 1.5, "versicolor"], [6.1, 2.8, "virginica"]], "queries": [[1.4, 3.3], [4.7, 1.4], [6.0, 2.9]], "k": 3},
            {"slug": "spam", "topic": "邮件分类", "points": [[2, 1, "正常"], [1, 2, "正常"], [8, 7, "垃圾"], [9, 8, "垃圾"], [7, 9, "垃圾"]], "queries": [[2, 2], [8, 8]], "k": 3},
            {"slug": "grades", "topic": "成绩分层", "points": [[60, 55, "及格"], [65, 70, "及格"], [85, 90, "优秀"], [90, 95, "优秀"], [75, 78, "良好"]], "queries": [[62, 60], [88, 92], [74, 76]], "k": 3},
            {"slug": "clusters", "topic": "点群分类", "points": [[0, 0, "红"], [1, 0, "红"], [0, 1, "红"], [10, 10, "蓝"], [11, 10, "蓝"], [10, 11, "蓝"]], "queries": [[0.5, 0.5], [10.5, 10.5]], "k": 3},
            {"slug": "sensors", "topic": "传感器状态", "points": [[20, 40, "正常"], [22, 42, "正常"], [80, 90, "告警"], [85, 88, "告警"], [50, 60, "观察"]], "queries": [[21, 41], [82, 89], [52, 58]], "k": 3},
            {"slug": "rentals", "topic": "租房偏好", "points": [[30, 2, "近地铁"], [32, 3, "近地铁"], [60, 8, "远地铁"], [65, 9, "远地铁"], [45, 5, "折中"]], "queries": [[31, 2.5], [62, 8.5], [46, 5.2]], "k": 3},
            {"slug": "colors", "topic": "颜色分类", "points": [[255, 0, "红"], [240, 10, "红"], [0, 255, "绿"], [10, 240, "绿"], [0, 0, "蓝"]], "queries": [[250, 5], [5, 245], [5, 5]], "k": 2},
            {"slug": "risk", "topic": "风险等级", "points": [[1, 1, "低"], [2, 2, "低"], [8, 8, "高"], [9, 9, "高"], [5, 5, "中"]], "queries": [[1.5, 1.5], [8.5, 8.5], [5, 5]], "k": 3},
            {"slug": "animals", "topic": "动物识别", "points": [[10, 20, "猫"], [12, 22, "猫"], [50, 60, "狗"], [52, 62, "狗"], [30, 40, "兔"]], "queries": [[11, 21], [51, 61], [31, 41]], "k": 2},
        ],
    },
    {
        "slug": "minimax-ttt",
        "title": "极小化极大：{topic}",
        "desc": "用 Minimax 与 α-β 剪枝为{topic}的井字棋局面寻找最佳落子，输出评分与搜索节点数。",
        "tags": ["games", "minimax"],
        "build": _minimax,
        "variants": [
            {"slug": "empty", "topic": "空棋盘", "board": "........."},
            {"slug": "center", "topic": "中心开局", "board": "O..X....."},
            {"slug": "corner", "topic": "角落开局", "board": "O.......X"},
            {"slug": "block", "topic": "必须阻挡", "board": "XXO..O..."},
            {"slug": "fork", "topic": "双杀机会", "board": "XO.XO...."},
            {"slug": "endgame", "topic": "残局", "board": "OXOXXO..."},
            {"slug": "draw", "topic": "和棋局面", "board": "OXOXOX..."},
            {"slug": "defense", "topic": "防守局面", "board": "..X..O..."},
            {"slug": "attack", "topic": "进攻局面", "board": "X..O..X.O"},
            {"slug": "late", "topic": "最后空间", "board": "OXOXXOOX."},
            {"slug": "win", "topic": "一步获胜", "board": "XX.....OO"},
        ],
    },
]

COMPLEX_EXAMPLES_ROUND13 = build_examples(
    difficulty="advanced",
    prefix="lib-complex",
    start=166,
    families=COMPLEX_FAMILIES,
)
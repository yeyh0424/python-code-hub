"""Fifteen additional advanced examples for the public library.

The examples extend ``library_complex.py`` with parsers, graph and geometry
algorithms, simulations, error correction, and a small functional interpreter.
They are intentionally self-contained and use only the standard library.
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
        difficulty="advanced",
    )


COMPLEX_EXAMPLES_ROUND7 = (
    _ex(
        "lib-complex-051-regex-engine",
        "迷你正则引擎：AST 与集合匹配",
        "递归下降解析正则表达式，用带记忆化的集合求值处理连接、分支、重复与字符类。",
        ["regex", "parsers", "automata"],
        """
        class RegexError(ValueError):
            pass

        class Parser:
            def __init__(self, pattern):
                self.pattern = pattern
                self.position = 0

            def parse(self):
                node = self.parse_alternation()
                if self.position != len(self.pattern):
                    raise RegexError("多余字符: " + self.pattern[self.position:])
                return node

            def peek(self):
                if self.position < len(self.pattern):
                    return self.pattern[self.position]
                return None

            def take(self):
                character = self.peek()
                if character is None:
                    raise RegexError("表达式意外结束")
                self.position += 1
                return character

            def parse_alternation(self):
                options = [self.parse_concatenation()]
                while self.peek() == "|":
                    self.take()
                    options.append(self.parse_concatenation())
                if len(options) == 1:
                    return options[0]
                return ("alt", tuple(options))

            def parse_concatenation(self):
                parts = []
                while self.peek() not in (None, ")", "|"):
                    parts.append(self.parse_repetition())
                if not parts:
                    return ("empty",)
                if len(parts) == 1:
                    return parts[0]
                return ("concat", tuple(parts))

            def parse_repetition(self):
                node = self.parse_atom()
                while self.peek() in ("*", "+", "?"):
                    operator = self.take()
                    node = (
                        {"*": ("star", node),
                         "+": ("plus", node),
                         "?": ("optional", node)}[operator]
                    )
                return node

            def parse_atom(self):
                character = self.take()
                if character == "(":
                    node = self.parse_alternation()
                    if self.peek() != ")":
                        raise RegexError("缺少右括号")
                    self.take()
                    return node
                if character == "[":
                    return self.parse_class()
                if character == ".":
                    return ("any",)
                if character == "^":
                    return ("start",)
                if character == "$":
                    return ("end",)
                if character == "\\\\":
                    escaped = self.take()
                    if escaped == "d":
                        return ("class", frozenset("0123456789"), False)
                    if escaped == "w":
                        return ("class", frozenset(
                            "abcdefghijklmnopqrstuvwxyz"
                            "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_"
                        ), False)
                    if escaped == "s":
                        return ("class", frozenset(" \\t\\n\\r\\f\\v"), False)
                    return ("char", escaped)
                if character in "*+?":
                    raise RegexError("量词前缺少原子")
                return ("char", character)

            def parse_class(self):
                negate = False
                if self.peek() == "^":
                    self.take()
                    negate = True
                characters = set()
                first = True
                while True:
                    character = self.peek()
                    if character is None:
                        raise RegexError("字符类没有结束")
                    if character == "]" and not first:
                        self.take()
                        break
                    start = self.take()
                    if start == "\\\\":
                        start = self.take()
                    if self.peek() == "-" and self.position + 1 < len(self.pattern):
                        self.take()
                        end = self.take()
                        if start > end:
                            raise RegexError("字符范围顺序错误")
                        for code in range(ord(start), ord(end) + 1):
                            characters.add(chr(code))
                    else:
                        characters.add(start)
                    first = False
                if not characters:
                    raise RegexError("字符类不能为空")
                return ("class", frozenset(characters), negate)

        def make_matcher(root, text):
            memo = {}

            def closure(child, start):
                seen = {start}
                queue = [start]
                while queue:
                    position = queue.pop()
                    for next_position in match(child, position):
                        if next_position not in seen:
                            seen.add(next_position)
                            queue.append(next_position)
                return frozenset(seen)

            def match(node, position):
                key = (node, position)
                if key in memo:
                    return memo[key]
                kind = node[0]

                if kind == "char":
                    result = (
                        frozenset({position + 1})
                        if position < len(text) and text[position] == node[1]
                        else frozenset()
                    )
                elif kind == "any":
                    result = (
                        frozenset({position + 1})
                        if position < len(text) and text[position] != "\\n"
                        else frozenset()
                    )
                elif kind == "class":
                    result = frozenset()
                    if position < len(text):
                        inside = text[position] in node[1]
                        if inside != node[2]:
                            result = frozenset({position + 1})
                elif kind == "start":
                    result = frozenset({position}) if position == 0 else frozenset()
                elif kind == "end":
                    result = (
                        frozenset({position}) if position == len(text) else frozenset()
                    )
                elif kind == "empty":
                    result = frozenset({position})
                elif kind == "concat":
                    positions = frozenset({position})
                    for child in node[1]:
                        next_positions = set()
                        for current in positions:
                            next_positions.update(match(child, current))
                        positions = frozenset(next_positions)
                        if not positions:
                            break
                    result = positions
                elif kind == "alt":
                    result = frozenset()
                    for child in node[1]:
                        result |= match(child, position)
                elif kind == "optional":
                    result = frozenset({position}) | match(node[1], position)
                elif kind == "star":
                    result = closure(node[1], position)
                elif kind == "plus":
                    first = match(node[1], position)
                    reached = set(first)
                    for current in first:
                        reached |= closure(node[1], current)
                    result = frozenset(reached)
                else:
                    raise RegexError("未知节点: " + kind)

                memo[key] = result
                return result

            return match

        def fullmatch(pattern, text):
            root = Parser(pattern).parse()
            return len(text) in make_matcher(root, text)(root, 0)

        def search(pattern, text):
            root = Parser(pattern).parse()
            matcher = make_matcher(root, text)
            return any(matcher(root, start) for start in range(len(text) + 1))

        cases = [
            ("a(b|c)*d", "ad", True),
            ("a(b|c)*d", "abcbcd", True),
            ("a(b|c)*d", "abce", False),
            ("^h.llo\\\\s+world$", "hello   world", True),
            ("^h.llo\\\\s+world$", "hello world!", False),
            ("[a-z]+@[a-z]+\\\\.com", "ada@example.com", True),
            ("colou?r", "color", True),
            ("colou?r", "colour", True),
            ("(ab)+", "ababab", True),
            ("(ab)+", "aba", False),
        ]

        for pattern, text, expected in cases:
            matched = fullmatch(pattern, text)
            status = "通过" if matched == expected else "失败"
            print(f"{status} | {pattern:<26} | {text!r:<22} -> {matched}")

        print("搜索示例:", search("[a-z]+@[a-z]+\\\\.com", "邮箱: ada@example.com"))
        print("锚点示例:", search("^abc$", "abc"))
        """,
    ),
    _ex(
        "lib-complex-052-myers-diff",
        "Myers 差分：最短编辑脚本",
        "用 Myers 算法在编辑图中寻找最短路径，重建两段文本之间的删除、插入与保留操作。",
        ["diff", "myers", "algorithms"],
        """
        def myers_diff(first, second):
            rows = len(first)
            cols = len(second)
            frontier = {1: 0}
            trace = []

            for step in range(rows + cols + 1):
                trace.append(frontier.copy())
                for diagonal in range(-step, step + 1, 2):
                    if diagonal == -step or (
                        diagonal != step
                        and frontier.get(diagonal - 1, -1)
                        < frontier.get(diagonal + 1, -1)
                    ):
                        row = frontier.get(diagonal + 1, 0)
                    else:
                        row = frontier.get(diagonal - 1, 0) + 1
                    col = row - diagonal
                    while (
                        row < rows
                        and col < cols
                        and first[row] == second[col]
                    ):
                        row += 1
                        col += 1
                    frontier[diagonal] = row
                    if row >= rows and col >= cols:
                        return backtrack(trace, first, second, rows, cols)
            raise RuntimeError("无法找到编辑路径")

        def backtrack(trace, first, second, row, col):
            operations = []
            for step in range(len(trace) - 1, -1, -1):
                frontier = trace[step]
                diagonal = row - col
                if diagonal == -step or (
                    diagonal != step
                    and frontier.get(diagonal - 1, -1)
                    < frontier.get(diagonal + 1, -1)
                ):
                    previous_diagonal = diagonal + 1
                else:
                    previous_diagonal = diagonal - 1
                previous_row = frontier.get(previous_diagonal, 0)
                previous_col = previous_row - previous_diagonal

                while row > previous_row and col > previous_col:
                    operations.append(("=", first[row - 1]))
                    row -= 1
                    col -= 1
                if step > 0:
                    if row == previous_row:
                        operations.append(("+", second[col - 1]))
                        col -= 1
                    else:
                        operations.append(("-", first[row - 1]))
                        row -= 1
            operations.reverse()
            return operations

        def apply_operations(operations):
            result = []
            for kind, value in operations:
                if kind in ("=", "+"):
                    result.append(value)
            return result

        old_lines = [
            "def greet(name):",
            "    return 'Hello ' + name",
            "",
            "print(greet('Ada'))",
        ]
        new_lines = [
            "def greet(name, punctuation='!'):",
            "    return f'Hello {name}{punctuation}'",
            "",
            "print(greet('Ada'))",
            "print(greet('Linus', '?'))",
        ]

        changes = myers_diff(old_lines, new_lines)
        labels = {"=": " ", "-": "-", "+": "+"}
        for kind, value in changes:
            print(f"{labels[kind]} {value}")

        insertions = sum(kind == "+" for kind, _ in changes)
        deletions = sum(kind == "-" for kind, _ in changes)
        print("插入:", insertions, "删除:", deletions)
        print("重建一致:", apply_operations(changes) == new_lines)

        a = list("ABCABBA")
        b = list("CBABAC")
        edit = myers_diff(a, b)
        print("字符差分:", "".join(kind + value for kind, value in edit))
        print("操作数量:", sum(kind != "=" for kind, _ in edit))
        """,
    ),
    _ex(
        "lib-complex-053-maze-generator",
        "迷宫生成与求解：DFS 雕刻和 BFS",
        "用随机深度优先搜索雕刻完美迷宫，再用广度优先搜索寻找起点到终点的最短路径。",
        ["maze", "dfs", "bfs"],
        """
        import random
        from collections import deque

        def generate_maze(width, height, seed):
            if width % 2 == 0:
                width += 1
            if height % 2 == 0:
                height += 1
            grid = [["#"] * width for _ in range(height)]
            rng = random.Random(seed)
            start = (1, 1)
            grid[start[1]][start[0]] = " "
            stack = [start]

            while stack:
                current_x, current_y = stack[-1]
                choices = []
                for delta_x, delta_y in ((2, 0), (-2, 0), (0, 2), (0, -2)):
                    next_x = current_x + delta_x
                    next_y = current_y + delta_y
                    if (
                        1 <= next_x < width - 1
                        and 1 <= next_y < height - 1
                        and grid[next_y][next_x] == "#"
                    ):
                        choices.append((next_x, next_y, delta_x, delta_y))
                if not choices:
                    stack.pop()
                    continue
                next_x, next_y, delta_x, delta_y = rng.choice(choices)
                grid[current_y + delta_y // 2][current_x + delta_x // 2] = " "
                grid[next_y][next_x] = " "
                stack.append((next_x, next_y))

            return grid, start, (width - 2, height - 2)

        def solve_maze(grid, start, goal):
            queue = deque([start])
            parent = {start: None}
            while queue:
                x, y = queue.popleft()
                if (x, y) == goal:
                    break
                for delta_x, delta_y in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    next_position = (x + delta_x, y + delta_y)
                    next_x, next_y = next_position
                    if (
                        0 <= next_y < len(grid)
                        and 0 <= next_x < len(grid[0])
                        and grid[next_y][next_x] in " S*"
                        and next_position not in parent
                    ):
                        parent[next_position] = (x, y)
                        queue.append(next_position)

            path = []
            current = goal
            while current is not None:
                path.append(current)
                current = parent.get(current)
            path.reverse()
            return path if path and path[0] == start else []

        width, height = 25, 13
        grid, start, goal = generate_maze(width, height, seed=11)

        def render(board, path=None, show_start=True):
            marked = {position for position in (path or [])}
            for y, row in enumerate(board):
                line = []
                for x, cell in enumerate(row):
                    if show_start and (x, y) == start:
                        line.append("S")
                    elif (x, y) == goal:
                        line.append("E")
                    elif (x, y) in marked:
                        line.append("*")
                    else:
                        line.append(cell)
                print("".join(line))

        print("迷宫尺寸:", width, "×", height)
        render(grid)
        path = solve_maze(grid, start, goal)
        print("最短路径长度:", len(path))
        render(grid, path)
        print("路径前五步:", path[:5])
        """,
    ),
    _ex(
        "lib-complex-054-langtons-ant",
        "兰顿蚂蚁：规则模拟与快照",
        "实现可配置转向规则的兰顿蚂蚁，在无限网格上模拟并用固定窗口打印多个时间快照。",
        ["simulation", "turing", "grid"],
        """
        DIRECTIONS = {
            "up": (0, -1),
            "right": (1, 0),
            "down": (0, 1),
            "left": (-1, 0),
        }
        ORDER = ("up", "right", "down", "left")

        class Ant:
            def __init__(self, rule="RL", x=0, y=0, facing="up"):
                self.rule = rule
                self.position = (x, y)
                self.facing = facing
                self.black = set()
                self.steps = 0

            def advance(self):
                x, y = self.position
                state = 1 if (x, y) in self.black else 0
                turn = self.rule[state]
                index = ORDER.index(self.facing)
                index = (index + (1 if turn == "R" else -1)) % 4
                self.facing = ORDER[index]
                if state == 0:
                    self.black.add((x, y))
                else:
                    self.black.remove((x, y))
                delta_x, delta_y = DIRECTIONS[self.facing]
                self.position = (x + delta_x, y + delta_y)
                self.steps += 1

            def render(self, left, right, top, bottom):
                lines = []
                for y in range(top, bottom + 1):
                    row = []
                    for x in range(left, right + 1):
                        if (x, y) == self.position:
                            row.append("*")
                        elif (x, y) in self.black:
                            row.append("#")
                        else:
                            row.append(".")
                    lines.append("".join(row))
                return "\\n".join(lines)

        def run(rule, checkpoints, window):
            ant = Ant(rule=rule)
            left, right, top, bottom = window
            frames = []
            for step in range(max(checkpoints) + 1):
                if step in checkpoints:
                    frames.append(
                        (
                            step,
                            len(ant.black),
                            ant.facing,
                            ant.render(left, right, top, bottom),
                        )
                    )
                if step == max(checkpoints):
                    break
                ant.advance()
            return ant, frames

        ant, frames = run("RL", {0, 25, 60, 120, 200}, (-10, 10, -5, 5))
        for step, black_count, facing, frame in frames:
            print(
                f"第 {step:>3} 步 | 黑格 {black_count} "
                f"| 方向 {facing}"
            )
            print(frame)
            print()

        print("最终坐标:", ant.position)
        print("总步数:", ant.steps)
        print("规则含义: 白色右转，黑色左转")
        """,
    ),
    _ex(
        "lib-complex-055-dpll-sat",
        "DPLL SAT 求解器：单元传播与纯文字",
        "实现 CNF 公式的 DPLL 回溯求解，包含单元传播、纯文字消除和模型验证。",
        ["sat", "logic", "backtracking"],
        """
        def simplify(clauses, assignment):
            simplified = []
            for clause in clauses:
                satisfied = False
                remaining = []
                for literal in clause:
                    variable = abs(literal)
                    value = assignment.get(variable)
                    if value is None:
                        remaining.append(literal)
                    elif (literal > 0) == value:
                        satisfied = True
                        break
                if satisfied:
                    continue
                if not remaining:
                    return None
                simplified.append(tuple(remaining))
            return simplified

        def unit_propagate(clauses, assignment, stats):
            clauses = list(clauses)
            assignment = dict(assignment)
            while True:
                clauses = simplify(clauses, assignment)
                if clauses is None:
                    return None
                unit = next(
                    (clause[0] for clause in clauses if len(clause) == 1),
                    None,
                )
                if unit is None:
                    return clauses, assignment
                variable = abs(unit)
                value = unit > 0
                if variable in assignment:
                    if assignment[variable] != value:
                        return None
                else:
                    assignment[variable] = value
                    stats["units"] += 1

        def pure_literal(clauses):
            signs = {}
            for clause in clauses:
                for literal in clause:
                    signs.setdefault(abs(literal), set()).add(literal > 0)
            for variable in sorted(signs):
                values = signs[variable]
                if len(values) == 1:
                    return variable, next(iter(values))
            return None

        def solve(clauses, stats=None):
            if stats is None:
                stats = {"decisions": 0, "units": 0, "pure": 0}

            def search(current_clauses, assignment):
                propagated = unit_propagate(
                    current_clauses, assignment, stats
                )
                if propagated is None:
                    return None
                current_clauses, assignment = propagated
                if not current_clauses:
                    return assignment

                pure = pure_literal(current_clauses)
                if pure is not None:
                    variable, value = pure
                    if variable not in assignment:
                        stats["pure"] += 1
                        return search(
                            current_clauses,
                            {**assignment, variable: value},
                        )

                variables = sorted({
                    abs(literal)
                    for clause in current_clauses
                    for literal in clause
                })
                variable = variables[0]
                for value in (True, False):
                    stats["decisions"] += 1
                    result = search(
                        current_clauses,
                        {**assignment, variable: value},
                    )
                    if result is not None:
                        return result
                return None

            return search(list(clauses), {}), stats

        def satisfied(clauses, model):
            for clause in clauses:
                if not any(
                    model.get(abs(literal)) == (literal > 0)
                    for literal in clause
                ):
                    return False
            return True

        formulas = [
            ("三变量可满足", [(1, 2), (-1, 3), (-2, 3)]),
            ("四变量不可满足", [(1, 2), (1, -2), (-1, 2), (-1, -2)]),
            ("混合公式", [(1, -2), (2, 3), (-3, 4), (-4, -1), (2, -4)]),
        ]
        for label, formula in formulas:
            model, stats = solve(formula)
            if model is None:
                print(f"{label}: 不可满足 | {stats}")
            else:
                print(f"{label}: 满足 | 模型={model} | {stats}")
                print("  验证:", satisfied(formula, model))
            print()
        """,
    ),
    _ex(
        "lib-complex-056-suffix-array",
        "后缀数组与 LCP：字符串索引",
        "构造后缀数组、Kasai LCP 数组，并利用二分查找定位模式串与最长重复子串。",
        ["strings", "suffix-array", "algorithms"],
        """
        def suffix_array(text):
            return sorted(range(len(text)), key=lambda index: text[index:])

        def lcp_array(text, suffixes):
            size = len(text)
            rank = [0] * size
            for order, index in enumerate(suffixes):
                rank[index] = order
            lcp = [0] * size
            length = 0
            for index in range(size):
                if rank[index] == 0:
                    continue
                previous = suffixes[rank[index] - 1]
                while (
                    index + length < size
                    and previous + length < size
                    and text[index + length] == text[previous + length]
                ):
                    length += 1
                lcp[rank[index]] = length
                if length:
                    length -= 1
            return lcp

        def search(text, suffixes, pattern):
            low, high = 0, len(suffixes)
            while low < high:
                middle = (low + high) // 2
                suffix = text[suffixes[middle]:]
                if suffix < pattern:
                    low = middle + 1
                else:
                    high = middle
            if low < len(suffixes):
                suffix = text[suffixes[low]:]
                if suffix.startswith(pattern):
                    return suffixes[low]
            return None

        text = "banana"
        suffixes = suffix_array(text)
        lcp = lcp_array(text, suffixes)
        print("文本:", text)
        print("后缀数组:", suffixes)
        print("后缀内容:")
        for index, order in enumerate(suffixes):
            print(f"  {index}: {text[order:]!r} | LCP={lcp[index]}")

        best = max(range(1, len(text)), key=lambda index: lcp[index])
        repeated = text[suffixes[best]:suffixes[best] + lcp[best]]
        print("最长重复子串:", repr(repeated), "长度", len(repeated))
        for pattern in ("ana", "nan", "ban", "xyz"):
            print(f"查找 {pattern!r}: 起始位置 {search(text, suffixes, pattern)}")
        print("数组长度一致:", len(suffixes) == len(text) == len(lcp))
        """,
    ),
    _ex(
        "lib-complex-057-convex-hull",
        "凸包：Monotone Chain 与鞋带公式",
        "用单调链算法求点集凸包，处理共线点与重复点，并计算凸多边形面积和周长。",
        ["geometry", "convex-hull", "algorithms"],
        """
        import math

        def cross(origin, first, second):
            return (
                (first[0] - origin[0]) * (second[1] - origin[1])
                - (first[1] - origin[1]) * (second[0] - origin[0])
            )

        def convex_hull(points):
            ordered = sorted(set(points))
            if len(ordered) <= 1:
                return ordered
            lower = []
            for point in ordered:
                while len(lower) >= 2 and cross(lower[-2], lower[-1], point) <= 0:
                    lower.pop()
                lower.append(point)
            upper = []
            for point in reversed(ordered):
                while len(upper) >= 2 and cross(upper[-2], upper[-1], point) <= 0:
                    upper.pop()
                upper.append(point)
            return lower[:-1] + upper[:-1]

        def polygon_area(polygon):
            if len(polygon) < 3:
                return 0.0
            total = 0
            for index, (x1, y1) in enumerate(polygon):
                x2, y2 = polygon[(index + 1) % len(polygon)]
                total += x1 * y2 - x2 * y1
            return abs(total) / 2

        def perimeter(polygon):
            if len(polygon) < 2:
                return 0.0
            return sum(
                math.dist(polygon[index], polygon[(index + 1) % len(polygon)])
                for index in range(len(polygon))
            )

        points = [
            (0, 0), (2, 0), (3, 1), (3, 3), (2, 4), (0, 3),
            (1, 1), (1, 2), (2, 2), (2, 1), (1, 0), (2, 1),
        ]
        hull = convex_hull(points)
        print("点数量:", len(points), "| 去重后:", len(set(points)))
        print("凸包顶点:", hull)
        print("面积:", polygon_area(hull))
        print("周长:", round(perimeter(hull), 6))
        print("全部共线:", convex_hull([(0, 0), (1, 1), (2, 2)]))
        print("单点:", convex_hull([(5, 5)]))
        """,
    ),
    _ex(
        "lib-complex-058-bk-tree-spellcheck",
        "BK 树拼写检查：编辑距离索引",
        "用编辑距离构建 BK 树，通过三角不等式剪枝快速召回给定距离内的拼写候选。",
        ["bk-tree", "strings", "search"],
        """
        def edit_distance(first, second):
            if len(first) < len(second):
                first, second = second, first
            previous = list(range(len(second) + 1))
            for row, left_character in enumerate(first, start=1):
                current = [row]
                for column, right_character in enumerate(second, start=1):
                    insert = current[column - 1] + 1
                    delete = previous[column] + 1
                    replace = previous[column - 1] + (
                        0 if left_character == right_character else 1
                    )
                    current.append(min(insert, delete, replace))
                previous = current
            return previous[-1]

        class BKTree:
            def __init__(self):
                self.root = None

            def add(self, word):
                if self.root is None:
                    self.root = (word, {})
                    return
                node = self.root
                while True:
                    distance = edit_distance(word, node[0])
                    if distance == 0:
                        return
                    children = node[1]
                    if distance not in children:
                        children[distance] = (word, {})
                        return
                    node = children[distance]

            def search(self, word, maximum):
                if self.root is None:
                    return []
                results = []
                stack = [self.root]
                while stack:
                    node_word, children = stack.pop()
                    distance = edit_distance(word, node_word)
                    if distance <= maximum:
                        results.append((distance, node_word))
                    low = distance - maximum
                    high = distance + maximum
                    for edge, child in children.items():
                        if low <= edge <= high:
                            stack.append(child)
                return sorted(results)

        vocabulary = [
            "python", "algorithm", "database", "receive", "separate",
            "function", "variable", "interface", "network", "browser",
            "iterator", "recursion", "compiler", "protocol",
        ]
        tree = BKTree()
        for word in vocabulary:
            tree.add(word)

        queries = ["pythom", "algortihm", "databse", "recieve", "browzer"]
        for query in queries:
            suggestions = tree.search(query, 2)
            print(f"{query:<10} -> {suggestions}")

        print("完全匹配:", tree.search("python", 0))
        print("编辑距离示例:", edit_distance("kitten", "sitting"))
        print("树中单词数:", len(vocabulary))
        """,
    ),
    _ex(
        "lib-complex-059-stable-marriage",
        "稳定婚姻：Gale-Shapley 配对",
        "实现延迟接受算法，让男方依次求婚，并验证结果中不存在互相更偏好的私奔配对。",
        ["matching", "greedy", "algorithms"],
        """
        def stable_marriage(men_preferences, women_preferences):
            free_men = list(men_preferences)
            next_choice = {man: 0 for man in men_preferences}
            engaged = {}

            while free_men:
                man = free_men.pop(0)
                preferences = men_preferences[man]
                if next_choice[man] >= len(preferences):
                    continue
                woman = preferences[next_choice[man]]
                next_choice[man] += 1
                if woman not in engaged:
                    engaged[woman] = man
                else:
                    current = engaged[woman]
                    if women_preferences[woman].index(man) < women_preferences[woman].index(current):
                        engaged[woman] = man
                        free_men.append(current)
                    else:
                        free_men.append(man)

            return {man: woman for woman, man in engaged.items()}

        def instability(matching, men_preferences, women_preferences):
            reverse = {woman: man for man, woman in matching.items()}
            for man, woman in matching.items():
                for preferred in men_preferences[man][:men_preferences[man].index(woman)]:
                    other_man = reverse[preferred]
                    if women_preferences[preferred].index(man) < women_preferences[preferred].index(other_man):
                        return man, preferred
            return None

        men = {
            "A": ["林", "陈", "周", "吴"],
            "B": ["陈", "林", "吴", "周"],
            "C": ["林", "周", "陈", "吴"],
            "D": ["周", "吴", "林", "陈"],
        }
        women = {
            "林": ["C", "B", "A", "D"],
            "陈": ["B", "A", "D", "C"],
            "周": ["A", "D", "C", "B"],
            "吴": ["D", "C", "B", "A"],
        }

        matching = stable_marriage(men, women)
        for man, woman in sorted(matching.items()):
            print(f"{man} ↔ {woman}")
        print("配对数量:", len(matching))
        print("是否存在不稳定配对:", instability(matching, men, women))
        print("男方偏好:", men)
        print("女方偏好:", women)
        """,
    ),
    _ex(
        "lib-complex-060-hamming-code",
        "汉明码：四位数据的纠错编码",
        "实现 Hamming(7,4) 编码、伴随式计算和单比特纠错，并遍历全部四位数据验证。",
        ["coding-theory", "binary", "error-correction"],
        """
        def encode(data_bits):
            first, second, third, fourth = data_bits
            bits = [0] * 8
            bits[3] = first
            bits[5] = second
            bits[6] = third
            bits[7] = fourth
            bits[1] = bits[3] ^ bits[5] ^ bits[7]
            bits[2] = bits[3] ^ bits[6] ^ bits[7]
            bits[4] = bits[5] ^ bits[6] ^ bits[7]
            return bits[1:]

        def decode(code):
            bits = [0] + list(code)
            syndrome = (
                (bits[1] ^ bits[3] ^ bits[5] ^ bits[7])
                + ((bits[2] ^ bits[3] ^ bits[6] ^ bits[7]) << 1)
                + ((bits[4] ^ bits[5] ^ bits[6] ^ bits[7]) << 2)
            )
            corrected = bits.copy()
            if 1 <= syndrome <= 7:
                corrected[syndrome] ^= 1
            data = [corrected[3], corrected[5], corrected[6], corrected[7]]
            return data, syndrome, corrected[1:]

        original = [1, 0, 1, 1]
        encoded = encode(original)
        print("原始数据:", original)
        print("编码结果:", encoded)
        print("校验位:", encoded[0], encoded[1], encoded[3])

        damaged = encoded.copy()
        damaged[4] ^= 1
        data, syndrome, repaired = decode(damaged)
        print("翻转第 5 位后:", damaged)
        print("伴随式:", syndrome)
        print("纠正结果:", repaired)
        print("恢复数据:", data, "| 正确:", data == original)

        failures = 0
        for value in range(16):
            bits = [(value >> index) & 1 for index in range(3, -1, -1)]
            code = encode(bits)
            for error_position in range(7):
                broken = code.copy()
                broken[error_position] ^= 1
                recovered, _, _ = decode(broken)
                if recovered != bits:
                    failures += 1
        print("全部 16×7 单比特错误失败数:", failures)
        print("编码率:", "4/7")
        """,
    ),
    _ex(
        "lib-complex-061-blockchain-pow",
        "区块链工作量证明：哈希链",
        "构造带 nonce 的哈希链，用难度前缀挖矿，并演示篡改交易后整条链验证失败。",
        ["blockchain", "hashing", "security"],
        """
        import hashlib
        import json

        class Block:
            def __init__(self, index, transactions, previous_hash, difficulty):
                self.index = index
                self.transactions = list(transactions)
                self.previous_hash = previous_hash
                self.difficulty = difficulty
                self.nonce = 0
                self.hash = self.mine()

            def payload(self):
                return json.dumps(
                    {
                        "index": self.index,
                        "transactions": self.transactions,
                        "previous_hash": self.previous_hash,
                        "nonce": self.nonce,
                    },
                    sort_keys=True,
                    ensure_ascii=False,
                )

            def mine(self):
                target = "0" * self.difficulty
                while True:
                    digest = hashlib.sha256(
                        (self.payload() + str(self.nonce)).encode("utf-8")
                    ).hexdigest()
                    if digest.startswith(target):
                        self.hash = digest
                        return digest
                    self.nonce += 1

        class Blockchain:
            def __init__(self, difficulty=3):
                self.difficulty = difficulty
                genesis = Block(0, ["创世区块"], "0" * 64, difficulty)
                self.chain = [genesis]

            def add_block(self, transactions):
                block = Block(
                    len(self.chain),
                    transactions,
                    self.chain[-1].hash,
                    self.difficulty,
                )
                self.chain.append(block)
                return block

            def valid(self):
                for index, block in enumerate(self.chain):
                    expected_previous = (
                        "0" * 64 if index == 0 else self.chain[index - 1].hash
                    )
                    digest = hashlib.sha256(
                        (block.payload() + str(block.nonce)).encode("utf-8")
                    ).hexdigest()
                    if (
                        block.previous_hash != expected_previous
                        or digest != block.hash
                        or not digest.startswith("0" * block.difficulty)
                    ):
                        return False
                return True

        chain = Blockchain(difficulty=3)
        chain.add_block(["Ada → Lin: 10 积分"])
        chain.add_block(["Lin → Ada: 4 积分", "周 → Ada: 2 积分"])

        for block in chain.chain:
            print(
                f"块 {block.index} | nonce={block.nonce:<6} "
                f"| 哈希={block.hash[:24]}…"
            )
        print("初始链有效:", chain.valid())

        chain.chain[1].transactions.append("攻击者 → 攻击者: 1000 积分")
        print("篡改交易后有效:", chain.valid())
        print("区块数量:", len(chain.chain))
        print("难度前缀:", "0" * chain.difficulty)
        """,
    ),
    _ex(
        "lib-complex-062-neural-network-xor",
        "神经网络：手写反向传播解决 XOR",
        "用纯 Python 实现 2-2-1 多层感知机、Sigmoid 反向传播和固定随机种子训练。",
        ["neural-network", "machine-learning", "math"],
        """
        import math
        import random

        def sigmoid(value):
            if value < -60:
                return 0.0
            if value > 60:
                return 1.0
            return 1 / (1 + math.exp(-value))

        rng = random.Random(42)
        hidden_weights = [
            [rng.uniform(-1, 1), rng.uniform(-1, 1)],
            [rng.uniform(-1, 1), rng.uniform(-1, 1)],
        ]
        hidden_bias = [rng.uniform(-1, 1), rng.uniform(-1, 1)]
        output_weights = [rng.uniform(-1, 1), rng.uniform(-1, 1)]
        output_bias = rng.uniform(-1, 1)
        learning_rate = 0.6

        def forward(inputs):
            hidden = []
            for index in range(2):
                total = (
                    hidden_weights[index][0] * inputs[0]
                    + hidden_weights[index][1] * inputs[1]
                    + hidden_bias[index]
                )
                hidden.append(sigmoid(total))
            total = (
                output_weights[0] * hidden[0]
                + output_weights[1] * hidden[1]
                + output_bias
            )
            return hidden, sigmoid(total)

        data = [((0, 0), 0.0), ((0, 1), 1.0), ((1, 0), 1.0), ((1, 1), 0.0)]

        for epoch in range(16000):
            for inputs, target in data:
                hidden, prediction = forward(inputs)
                output_error = prediction - target
                output_delta = output_error * prediction * (1 - prediction)
                hidden_deltas = [
                    output_delta * output_weights[index] * hidden[index] * (1 - hidden[index])
                    for index in range(2)
                ]

                for index in range(2):
                    output_weights[index] -= learning_rate * output_delta * hidden[index]
                output_bias -= learning_rate * output_delta

                for index in range(2):
                    for feature in range(2):
                        hidden_weights[index][feature] -= (
                            learning_rate * hidden_deltas[index] * inputs[feature]
                        )
                    hidden_bias[index] -= learning_rate * hidden_deltas[index]

            if epoch in (0, 4000, 8000, 15999):
                loss = sum(
                    0.5 * (forward(inputs)[1] - target) ** 2
                    for inputs, target in data
                )
                print(f"轮次 {epoch:>5} | 损失 {loss:.6f}")

        print("训练结果:")
        for inputs, target in data:
            prediction = forward(inputs)[1]
            print(
                f"  {inputs} -> {prediction:.4f} "
                f"(目标 {target}, 判定 {int(prediction > 0.5)})"
            )
        print("最终参数已收敛:", all(
            abs(forward(inputs)[1] - target) < 0.1 for inputs, target in data
        ))
        """,
    ),
    _ex(
        "lib-complex-063-ray-tracer",
        "光线投射：ASCII 球体渲染",
        "从相机发出射线，计算与多个球体的最近交点，再按漫反射和镜面高光映射为 ASCII 灰度。",
        ["raytracing", "graphics", "geometry"],
        """
        import math

        def subtract(first, second):
            return (
                first[0] - second[0],
                first[1] - second[1],
                first[2] - second[2],
            )

        def add(first, second):
            return (
                first[0] + second[0],
                first[1] + second[1],
                first[2] + second[2],
            )

        def scale(vector, factor):
            return (vector[0] * factor, vector[1] * factor, vector[2] * factor)

        def dot(first, second):
            return (
                first[0] * second[0]
                + first[1] * second[1]
                + first[2] * second[2]
            )

        def normalize(vector):
            length = math.sqrt(dot(vector, vector))
            if length == 0:
                return (0.0, 0.0, 0.0)
            return scale(vector, 1 / length)

        def hit_sphere(origin, direction, center, radius):
            offset = subtract(origin, center)
            a = dot(direction, direction)
            b = 2 * dot(offset, direction)
            c = dot(offset, offset) - radius * radius
            discriminant = b * b - 4 * a * c
            if discriminant < 0:
                return None
            root = math.sqrt(discriminant)
            near = (-b - root) / (2 * a)
            far = (-b + root) / (2 * a)
            if near > 0.001:
                return near
            if far > 0.001:
                return far
            return None

        spheres = [
            ((-0.7, 0.05, 3.2), 0.9),
            ((0.8, 0.15, 4.4), 1.1),
            ((0.05, -0.45, 2.2), 0.55),
        ]
        light = (-3.0, 4.0, -2.0)
        characters = " .:-=+*#%@"
        width, height = 64, 24
        origin = (0.0, 0.0, 0.0)

        print("光线投射 ASCII 渲染")
        for row in range(height):
            screen_y = (0.5 - row / (height - 1)) * 1.1
            line = []
            for column in range(width):
                screen_x = (column / (width - 1) - 0.5) * 2.8
                direction = normalize((screen_x, screen_y, 1.1))
                nearest = None
                nearest_center = None
                for center, radius in spheres:
                    distance = hit_sphere(origin, direction, center, radius)
                    if distance is not None and (nearest is None or distance < nearest):
                        nearest = distance
                        nearest_center = center
                if nearest is None:
                    line.append(".")
                    continue
                point = add(origin, scale(direction, nearest))
                normal = normalize(subtract(point, nearest_center))
                light_direction = normalize(subtract(light, point))
                diffuse = max(0.0, dot(normal, light_direction))
                half_vector = normalize(add(light_direction, scale(direction, -1)))
                specular = max(0.0, dot(normal, half_vector)) ** 32
                shade = min(1.0, 0.12 + 0.8 * diffuse + 0.45 * specular)
                index = min(len(characters) - 1, int(shade * len(characters)))
                line.append(characters[index])
            print("".join(line))

        print("球体数量:", len(spheres))
        print("分辨率:", width, "×", height)
        print("光源坐标:", light)
        """,
    ),
    _ex(
        "lib-complex-064-csp-scheduler",
        "约束满足：会议室排期求解器",
        "用 MRV 变量选择、前向检查与回溯搜索，在容量、时段和讲者约束下安排会议。",
        ["csp", "backtracking", "scheduling"],
        """
        class CSP:
            def __init__(self, variables, domains, constraints):
                self.variables = variables
                self.domains = domains
                self.constraints = constraints

            def compatible(self, left, left_value, right, right_value):
                for constraint in self.constraints.get((left, right), ()):
                    if not constraint(left_value, right_value):
                        return False
                return True

            def forward_check(self, variable, value, domains, assignment):
                reduced = {
                    name: list(values) for name, values in domains.items()
                }
                reduced[variable] = [value]
                for other in self.variables:
                    if other == variable or other in assignment:
                        continue
                    allowed = []
                    for candidate in reduced[other]:
                        if not self.compatible(variable, value, other, candidate):
                            continue
                        if all(
                            self.compatible(assigned, assigned_value, other, candidate)
                            for assigned, assigned_value in assignment.items()
                        ):
                            allowed.append(candidate)
                    if not allowed:
                        return None
                    reduced[other] = allowed
                return reduced

            def solve(self):
                stats = {"assignments": 0, "backtracks": 0}

                def search(assignment, domains):
                    unassigned = [
                        name for name in self.variables if name not in assignment
                    ]
                    if not unassigned:
                        return assignment
                    variable = min(
                        unassigned,
                        key=lambda name: (
                            len(domains[name]),
                            -sum(
                                1
                                for pair in self.constraints
                                if name in pair
                            ),
                            name,
                        ),
                    )
                    for value in domains[variable]:
                        if any(
                            not self.compatible(variable, value, other, other_value)
                            for other, other_value in assignment.items()
                        ):
                            continue
                        stats["assignments"] += 1
                        reduced = self.forward_check(
                            variable, value, domains, assignment
                        )
                        if reduced is None:
                            stats["backtracks"] += 1
                            continue
                        next_assignment = dict(assignment)
                        next_assignment[variable] = value
                        result = search(next_assignment, reduced)
                        if result is not None:
                            return result
                        stats["backtracks"] += 1
                    return None

                return search({}, self.domains), stats

        def build_problem():
            talks = {
                "keynote": {"size": 90, "speaker": "Ada", "slots": (1, 2)},
                "ml": {"size": 50, "speaker": "Ada", "slots": (2, 3)},
                "security": {"size": 40, "speaker": "Lin", "slots": (1, 3)},
                "closing": {"size": 70, "speaker": "Lin", "slots": (2, 3)},
            }
            rooms = {"A": 100, "B": 60, "C": 30}
            variables = tuple(talks)
            domains = {}
            for name, info in talks.items():
                domains[name] = [
                    (slot, room)
                    for slot in info["slots"]
                    for room, capacity in rooms.items()
                    if capacity >= info["size"]
                ]

            constraints = {}
            for left in variables:
                for right in variables:
                    if left == right:
                        continue
                    rules = []
                    rules.append(
                        lambda left_value, right_value: (
                            left_value[0] != right_value[0]
                            or left_value[1] != right_value[1]
                        )
                    )
                    if talks[left]["speaker"] == talks[right]["speaker"]:
                        rules.append(
                            lambda left_value, right_value: (
                                left_value[0] != right_value[0]
                            )
                        )
                    constraints[(left, right)] = rules

            constraints[("ml", "security")].append(
                lambda left_value, right_value: left_value[0] < right_value[0]
            )
            return talks, rooms, variables, domains, constraints

        talks, rooms, variables, domains, constraints = build_problem()
        print("讲者与容量:")
        for name, info in talks.items():
            print(
                f"  {name:<9} {info['size']} 人 | 讲者 {info['speaker']} "
                f"| 可选时段 {info['slots']}"
            )
        print("房间容量:", rooms)
        print("原始定义域:", domains)

        solution, stats = CSP(variables, domains, constraints).solve()
        print("搜索统计:", stats)
        if solution is None:
            print("无解")
        else:
            print("排期方案:")
            for name in variables:
                slot, room = solution[name]
                print(
                    f"  {name:<9} 时段 {slot} | 房间 {room} "
                    f"(容量 {rooms[room]})"
                )
            used_rooms = {(value[0], value[1]) for value in solution.values()}
            print("占用槽位数:", len(used_rooms), "| 无冲突:", len(used_rooms) == len(solution))
        """,
    ),
    _ex(
        "lib-complex-065-lambda-calculus",
        "λ 演算：解析与 β 归约",
        "实现无类型 λ 演算的递归下降解析、自由变量分析、避免捕获的替换和左最外归约。",
        ["lambda-calculus", "interpreter", "functional"],
        """
        class LambdaError(ValueError):
            pass

        def tokenize(text):
            tokens = []
            index = 0
            while index < len(text):
                character = text[index]
                if character.isspace():
                    index += 1
                elif character in "λ.()":
                    tokens.append(character)
                    index += 1
                elif character.isalpha() or character == "_":
                    start = index
                    while index < len(text) and (text[index].isalnum() or text[index] == "_"):
                        index += 1
                    tokens.append(text[start:index])
                else:
                    raise LambdaError("无法识别字符: " + character)
            return tokens

        class Parser:
            def __init__(self, text):
                self.tokens = tokenize(text)
                self.position = 0

            def peek(self):
                if self.position < len(self.tokens):
                    return self.tokens[self.position]
                return None

            def take(self):
                token = self.peek()
                if token is None:
                    raise LambdaError("表达式意外结束")
                self.position += 1
                return token

            def parse(self):
                term = self.parse_expression()
                if self.position != len(self.tokens):
                    raise LambdaError("多余记号: " + str(self.tokens[self.position:]))
                return term

            def parse_expression(self):
                if self.peek() == "λ":
                    self.take()
                    parameter = self.take()
                    if self.peek() != ".":
                        raise LambdaError("λ 后缺少点号")
                    self.take()
                    return ("lam", parameter, self.parse_expression())
                term = self.parse_atom()
                while self.peek() not in (None, ")"):
                    term = ("app", term, self.parse_atom())
                return term

            def parse_atom(self):
                token = self.take()
                if token == "(":
                    term = self.parse_expression()
                    if self.peek() != ")":
                        raise LambdaError("缺少右括号")
                    self.take()
                    return term
                if token in ("λ", ".", ")"):
                    raise LambdaError("原子位置出现错误记号: " + token)
                return ("var", token)

        def free_variables(term, bound=frozenset()):
            kind = term[0]
            if kind == "var":
                return set() if term[1] in bound else {term[1]}
            if kind == "lam":
                return free_variables(term[2], bound | {term[1]})
            return free_variables(term[1], bound) | free_variables(term[2], bound)

        def fresh_name(base, used):
            candidate = base + "1"
            counter = 2
            while candidate in used:
                candidate = base + str(counter)
                counter += 1
            return candidate

        def substitute(term, name, replacement):
            kind = term[0]
            if kind == "var":
                return replacement if term[1] == name else term
            if kind == "app":
                return (
                    "app",
                    substitute(term[1], name, replacement),
                    substitute(term[2], name, replacement),
                )
            parameter, body = term[1], term[2]
            if parameter == name:
                return term
            if parameter in free_variables(replacement):
                used = (
                    free_variables(replacement)
                    | free_variables(body)
                    | {name, parameter}
                )
                renamed = fresh_name(parameter, used)
                body = substitute(body, parameter, ("var", renamed))
                parameter = renamed
            return ("lam", parameter, substitute(body, name, replacement))

        def beta_step(term):
            kind = term[0]
            if kind == "app":
                function, argument = term[1], term[2]
                if function[0] == "lam":
                    return substitute(function[2], function[1], argument)
                reduced = beta_step(function)
                if reduced is not None:
                    return ("app", reduced, argument)
                reduced = beta_step(argument)
                if reduced is not None:
                    return ("app", function, reduced)
            elif kind == "lam":
                reduced = beta_step(term[2])
                if reduced is not None:
                    return ("lam", term[1], reduced)
            return None

        def normalize(term, limit=120):
            trace = [term]
            for _ in range(limit):
                reduced = beta_step(term)
                if reduced is None:
                    break
                term = reduced
                trace.append(term)
            return trace

        def pretty(term):
            kind = term[0]
            if kind == "var":
                return term[1]
            if kind == "lam":
                return "λ" + term[1] + "." + pretty(term[2])
            return "(" + pretty(term[1]) + " " + pretty(term[2]) + ")"

        def apply_many(function, *arguments):
            term = function
            for argument in arguments:
                term = ("app", term, argument)
            return term

        def show(term, limit=120):
            trace = normalize(term, limit)
            for index, item in enumerate(trace[:6]):
                print(f"  {index:>2}: {pretty(item)}")
            if len(trace) > 6:
                print("  ...")
                print(f"  {len(trace) - 1:>2}: {pretty(trace[-1])}")
            print("  归约步数:", len(trace) - 1)

        identity = Parser("λx. x").parse()
        constant = Parser("λx.λy. x").parse()
        self_apply = Parser("λx. x x").parse()

        print("恒等函数应用于 y:")
        print("  结果:", pretty(beta_step(("app", identity, ("var", "y")))))

        print("常函数应用于 a、b:")
        term = apply_many(constant, ("var", "a"), ("var", "b"))
        print("  结果:", pretty(normalize(term)[-1]))

        print("自应用:")
        term = ("app", self_apply, ("lam", "z", ("var", "z")))
        print("  结果:", pretty(normalize(term)[-1]))

        two = Parser("λf.λx. f (f x)").parse()
        three = Parser("λf.λx. f (f (f x))").parse()
        plus = Parser("λm.λn.λf.λx. m f (n f x)").parse()
        print("邱奇数 2 + 3:")
        show(apply_many(plus, two, three))
        print("自由变量:", free_variables(("lam", "x", ("app", ("var", "x"), ("var", "y")))))
        """,
    ),
)
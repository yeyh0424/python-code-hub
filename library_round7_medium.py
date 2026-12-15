"""Fifteen additional intermediate examples for the public library.

The examples extend ``library_medium.py`` and focus on data structures,
searching, dynamic programming, and small numerical algorithms.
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
        difficulty="intermediate",
    )


MEDIUM_EXAMPLES_ROUND7 = (
    _ex(
        "lib-medium-051-rpn-evaluator",
        "逆波兰表达式：后缀求值器",
        "用栈求值后缀表达式，支持四个基本运算符、错误检测和多组测试用例。",
        ["stack", "parsing", "algorithms"],
        """
        OPERATORS = {
            "+": lambda left, right: left + right,
            "-": lambda left, right: left - right,
            "*": lambda left, right: left * right,
            "/": lambda left, right: left / right,
        }

        def evaluate(expression):
            stack = []
            for token in expression.split():
                if token in OPERATORS:
                    if len(stack) < 2:
                        raise ValueError("运算符缺少操作数: " + token)
                    right = stack.pop()
                    left = stack.pop()
                    stack.append(OPERATORS[token](left, right))
                else:
                    try:
                        stack.append(float(token))
                    except ValueError as error:
                        raise ValueError("无法识别的记号: " + token) from error
            if len(stack) != 1:
                raise ValueError("表达式没有唯一结果")
            return stack[0]

        examples = [
            "3 4 + 2 *",
            "5 1 2 + 4 * + 3 -",
            "8 2 / 3 +",
        ]
        for expression in examples:
            print(f"{expression:<24} = {evaluate(expression):.2f}")

        try:
            evaluate("1 +")
        except ValueError as error:
            print("错误处理:", error)
        """,
    ),
    _ex(
        "lib-medium-052-min-stack",
        "最小栈：O(1) 查询最小值",
        "维护一个辅助栈记录每个位置的最小值，使 push、pop、top 和 get_min 都是常数时间。",
        ["classes", "stack", "design"],
        """
        class MinStack:
            def __init__(self):
                self._items = []
                self._minimums = []

            def push(self, value):
                self._items.append(value)
                if self._minimums:
                    self._minimums.append(min(value, self._minimums[-1]))
                else:
                    self._minimums.append(value)

            def pop(self):
                if not self._items:
                    raise IndexError("栈为空")
                self._minimums.pop()
                return self._items.pop()

            def top(self):
                return self._items[-1]

            def get_min(self):
                return self._minimums[-1]

        stack = MinStack()
        for value in (5, 3, 7, 2, 6):
            stack.push(value)
            print(f"push {value}: top={stack.top()}, min={stack.get_min()}")

        while stack._items:
            print("pop ->", stack.pop(), "| 剩余最小值:", stack.get_min() if stack._items else "无")
        """,
    ),
    _ex(
        "lib-medium-053-ring-buffer",
        "环形缓冲区：固定容量覆盖写入",
        "用固定长度数组和写指针实现环形缓冲区，按时间顺序读出最新数据。",
        ["classes", "buffer", "data-structures"],
        """
        class RingBuffer:
            def __init__(self, capacity):
                if capacity <= 0:
                    raise ValueError("容量必须为正数")
                self.capacity = capacity
                self._items = [None] * capacity
                self._next = 0
                self._count = 0

            def append(self, value):
                self._items[self._next] = value
                self._next = (self._next + 1) % self.capacity
                self._count = min(self._count + 1, self.capacity)

            def to_list(self):
                start = (self._next - self._count) % self.capacity
                return [
                    self._items[(start + offset) % self.capacity]
                    for offset in range(self._count)
                ]

            @property
            def is_full(self):
                return self._count == self.capacity

        buffer = RingBuffer(3)
        for value in range(1, 6):
            buffer.append(value)
            print(f"写入 {value}: {buffer.to_list()} | 已满={buffer.is_full}")

        buffer.append(6)
        print("覆盖后:", buffer.to_list())
        print("容量:", buffer.capacity, "当前元素:", buffer._count)
        """,
    ),
    _ex(
        "lib-medium-054-sparse-matrix",
        "稀疏矩阵：字典存储、加法与乘法",
        "只保存非零元素，用字典索引实现矩阵加法和乘法，再还原为稠密行。",
        ["matrices", "dicts", "algorithms"],
        """
        class SparseMatrix:
            def __init__(self, rows, cols, values=None):
                self.rows = rows
                self.cols = cols
                self.values = {
                    position: value
                    for position, value in (values or {}).items()
                    if value != 0
                }

            @classmethod
            def from_dense(cls, matrix):
                rows = len(matrix)
                cols = len(matrix[0]) if rows else 0
                values = {}
                for row in range(rows):
                    for col in range(cols):
                        if matrix[row][col]:
                            values[(row, col)] = matrix[row][col]
                return cls(rows, cols, values)

            def __add__(self, other):
                if (self.rows, self.cols) != (other.rows, other.cols):
                    raise ValueError("矩阵尺寸不一致")
                values = dict(self.values)
                for position, value in other.values.items():
                    values[position] = values.get(position, 0) + value
                return SparseMatrix(self.rows, self.cols, values)

            def __matmul__(self, other):
                if self.cols != other.rows:
                    raise ValueError("矩阵尺寸不匹配")
                values = {}
                for (row, inner), left in self.values.items():
                    for (inner2, col), right in other.values.items():
                        if inner == inner2:
                            position = (row, col)
                            values[position] = values.get(position, 0) + left * right
                return SparseMatrix(self.rows, other.cols, values)

            def to_dense(self):
                return [
                    [self.values.get((row, col), 0) for col in range(self.cols)]
                    for row in range(self.rows)
                ]

        left = SparseMatrix.from_dense([[1, 0, 2], [0, 0, 3], [4, 0, 0]])
        right = SparseMatrix.from_dense([[0, 5, 0], [0, 0, 0], [6, 0, 7]])
        print("A 非零项:", sorted(left.values.items()))
        print("A + B:", (left + right).to_dense())
        print("A × B:", (left @ right).to_dense())
        print("B 非零个数:", len(right.values))
        """,
    ),
    _ex(
        "lib-medium-055-interval-scheduling",
        "区间调度：选择最多的不重叠任务",
        "按结束时间贪心选择活动，输出被选中的任务、总占用时间与被跳过任务。",
        ["greedy", "intervals", "scheduling"],
        """
        jobs = [
            ("晨会", 9, 10),
            ("需求评审", 9, 11),
            ("代码审查", 10, 12),
            ("客户电话", 11, 13),
            ("文档整理", 12, 14),
            ("方案讨论", 13, 15),
        ]

        def schedule(items):
            ordered = sorted(items, key=lambda job: (job[2], job[1]))
            chosen = []
            last_end = float("-inf")
            for name, start, end in ordered:
                if start >= last_end:
                    chosen.append((name, start, end))
                    last_end = end
            return chosen

        chosen = schedule(jobs)
        chosen_names = {job[0] for job in chosen}
        for name, start, end in jobs:
            mark = "选中" if name in chosen_names else "跳过"
            print(f"{mark} {name:<8} {start:02d}:00–{end:02d}:00")

        print("选中数量:", len(chosen))
        print("总占用:", sum(end - start for _, start, end in chosen), "小时")
        """,
    ),
    _ex(
        "lib-medium-056-meeting-rooms",
        "会议室占用：扫描线求峰值",
        "把每个会议拆成开始和结束事件，排序扫描得到同时占用的最大会议室数量和时刻。",
        ["intervals", "sweep-line", "scheduling"],
        """
        def peak_usage(intervals):
            events = []
            for start, end in intervals:
                events.append((start, 1))
                events.append((end, -1))
            events.sort(key=lambda event: (event[0], event[1]))

            current = 0
            peak = 0
            peak_time = None
            for time, delta in events:
                current += delta
                if current > peak:
                    peak = current
                    peak_time = time
            return peak, peak_time

        first = [(9, 10), (9, 11), (10, 12), (11, 13)]
        second = [(9, 11), (9, 12), (10, 11), (13, 14)]

        for label, intervals in (("安排一", first), ("安排二", second)):
            rooms, moment = peak_usage(intervals)
            print(f"{label}: 峰值 {rooms} 间，发生在 {moment}:00")
            print("  时间线:", sorted(intervals))

        print("第一组会议总时长:", sum(end - start for start, end in first), "小时")
        """,
    ),
    _ex(
        "lib-medium-057-longest-unique-substring",
        "最长无重复子串：滑动窗口",
        "用左边界和最近出现位置维护无重复字符窗口，返回长度和对应的子串。",
        ["sliding-window", "strings", "algorithms"],
        """
        def longest_unique(text):
            last_seen = {}
            left = 0
            best_left = 0
            best_right = 0

            for right, character in enumerate(text):
                if character in last_seen and last_seen[character] >= left:
                    left = last_seen[character] + 1
                last_seen[character] = right
                if right - left > best_right - best_left:
                    best_left, best_right = left, right

            return text[best_left:best_right + 1]

        for sample in ("abcabcbb", "pwwkew", "dvdf", "abcdef", ""):
            result = longest_unique(sample)
            print(f"{sample!r:<12} 最长 {len(result)} 位: {result!r}")

        print("验证 pwwkew:", len(longest_unique("pwwkew")) == 3)
        """,
    ),
    _ex(
        "lib-medium-058-subarray-sum-k",
        "子数组和等于 K：前缀和计数",
        "用前缀和与哈希表统计和为目标值的连续子数组数量，并返回一个实例区间。",
        ["prefix-sum", "dicts", "algorithms"],
        """
        def count_subarrays(numbers, target):
            prefix = 0
            seen = {0: 1}
            total = 0
            for value in numbers:
                prefix += value
                total += seen.get(prefix - target, 0)
                seen[prefix] = seen.get(prefix, 0) + 1
            return total

        def find_subarray(numbers, target):
            prefix = 0
            positions = {0: -1}
            for index, value in enumerate(numbers):
                prefix += value
                if prefix - target in positions:
                    return positions[prefix - target] + 1, index
                positions.setdefault(prefix, index)
            return None

        numbers = [1, 2, 3, -2, 2]
        target = 3
        print("数组:", numbers, "目标:", target)
        print("满足条件的子数组数:", count_subarrays(numbers, target))
        bounds = find_subarray(numbers, target)
        if bounds:
            start, end = bounds
            print("实例区间:", (start, end), "子数组:", numbers[start:end + 1])
        print("零目标计数:", count_subarrays([0, 0, 0], 0))
        """,
    ),
    _ex(
        "lib-medium-059-rabin-karp",
        "Rabin-Karp：滚动哈希字符串搜索",
        "用滚动哈希在文本中查找模式串，遇到哈希命中后再逐字符比较以排除碰撞。",
        ["hash", "strings", "search"],
        """
        def rabin_karp(text, pattern, base=257, modulus=1_000_000_007):
            if not pattern or len(pattern) > len(text):
                return []

            length = len(pattern)
            highest = pow(base, length - 1, modulus)
            pattern_hash = 0
            window_hash = 0
            for character in pattern:
                pattern_hash = (pattern_hash * base + ord(character)) % modulus
            for character in text[:length]:
                window_hash = (window_hash * base + ord(character)) % modulus

            positions = []
            for start in range(len(text) - length + 1):
                if window_hash == pattern_hash:
                    if text[start:start + length] == pattern:
                        positions.append(start)
                if start + length < len(text):
                    window_hash = (
                        (window_hash - ord(text[start]) * highest) * base
                        + ord(text[start + length])
                    ) % modulus
            return positions

        haystack = "abracadabra abracadabra"
        for needle in ("abra", "cad", "zzz"):
            matches = rabin_karp(haystack, needle)
            print(f"{needle!r:<6} 出现在 {matches}")
        print("重叠匹配:", rabin_karp("aaaaa", "aa"))
        print("哈希基数与模数:", 257, 1_000_000_007)
        """,
    ),
    _ex(
        "lib-medium-060-flood-fill",
        "洪水填充：四邻域颜色替换",
        "从起点开始用栈扩散，只替换同色连通区域，返回修改的格子数量并打印前后网格。",
        ["grid", "bfs", "algorithms"],
        """
        def flood_fill(grid, row, col, new_color):
            old_color = grid[row][col]
            if old_color == new_color:
                return 0
            rows = len(grid)
            cols = len(grid[0])
            stack = [(row, col)]
            grid[row][col] = new_color
            changed = 1
            while stack:
                current_row, current_col = stack.pop()
                for delta_row, delta_col in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    next_row = current_row + delta_row
                    next_col = current_col + delta_col
                    if 0 <= next_row < rows and 0 <= next_col < cols:
                        if grid[next_row][next_col] == old_color:
                            grid[next_row][next_col] = new_color
                            changed += 1
                            stack.append((next_row, next_col))
            return changed

        grid = [
            [1, 1, 1, 2, 2],
            [1, 0, 1, 2, 0],
            [1, 1, 1, 0, 2],
            [2, 2, 0, 2, 2],
        ]

        def show(board):
            symbols = {0: ".", 1: "#", 2: "o", 3: "*"}
            for row in board:
                print(" ".join(symbols.get(value, "?") for value in row))

        print("填充前:")
        show(grid)
        count = flood_fill(grid, 0, 0, 3)
        print("填充后（起点左上角，旧色 1 换成 3）:")
        show(grid)
        print("修改格子数:", count)
        """,
    ),
    _ex(
        "lib-medium-061-kway-merge",
        "K 路归并：堆合并多个有序序列",
        "把多个已排序列表放入最小堆，逐步弹出当前最小值并补充同列表的下一个元素。",
        ["heapq", "sorting", "algorithms"],
        """
        import heapq

        def merge_sorted(sequences):
            heap = []
            for list_index, sequence in enumerate(sequences):
                if sequence:
                    heapq.heappush(heap, (sequence[0], list_index, 0))

            merged = []
            while heap:
                value, list_index, item_index = heapq.heappop(heap)
                merged.append(value)
                next_index = item_index + 1
                if next_index < len(sequences[list_index]):
                    heapq.heappush(
                        heap,
                        (sequences[list_index][next_index], list_index, next_index),
                    )
            return merged

        sequences = [
            [1, 4, 7, 10],
            [2, 5, 8],
            [],
            [3, 6, 9, 11, 12],
        ]
        merged = merge_sorted(sequences)
        for index, sequence in enumerate(sequences):
            print(f"序列 {index}: {sequence}")
        print("合并结果:", merged)
        print("是否有序:", merged == sorted(merged))

        total = sum(len(sequence) for sequence in sequences)
        print("总元素数:", total, "| 使用 heapq.merge 校验:", list(heapq.merge(*sequences)) == merged)
        """,
    ),
    _ex(
        "lib-medium-062-top-k-frequent",
        "高频词：Counter 与 nsmallest 榜单",
        "对文本分词后统计词频，使用堆选出前 K 个词，并用计数作为稳定的排序依据。",
        ["counter", "heapq", "text"],
        """
        import heapq
        import re
        from collections import Counter

        text = (
            "the quick brown fox jumps over the lazy dog "
            "the dog barks and the fox runs"
        )
        words = re.findall(r"[a-z]+", text.lower())
        counts = Counter(words)

        def top_words(counter, limit):
            return heapq.nsmallest(
                limit,
                counter.items(),
                key=lambda item: (-item[1], item[0]),
            )

        print("总词数:", len(words), "| 不同词数:", len(counts))
        for rank, (word, count) in enumerate(top_words(counts, 5), start=1):
            print(f"{rank}. {word:<8} {count} 次")

        print("the 的频率:", counts["the"])
        print("最长词:", max(counts, key=lambda word: (len(word), word)))
        """,
    ),
    _ex(
        "lib-medium-063-matrix-determinant",
        "行列式：带主元的高斯消元",
        "通过选主元、行交换和消元计算矩阵行列式，展示符号变化与奇异矩阵判断。",
        ["matrices", "math", "algorithms"],
        """
        def determinant(matrix):
            size = len(matrix)
            if size == 0:
                return 1.0
            work = [row[:] for row in matrix]
            sign = 1.0
            result = 1.0

            for column in range(size):
                pivot = max(
                    range(column, size),
                    key=lambda row: abs(work[row][column]),
                )
                if abs(work[pivot][column]) < 1e-12:
                    return 0.0
                if pivot != column:
                    work[column], work[pivot] = work[pivot], work[column]
                    sign *= -1
                pivot_value = work[column][column]
                result *= pivot_value
                for row in range(column + 1, size):
                    factor = work[row][column] / pivot_value
                    for index in range(column, size):
                        work[row][index] -= factor * work[column][index]

            return sign * result

        matrices = [
            [[1, 2], [3, 4]],
            [[2, 0, 1], [1, 3, 2], [1, 1, 1]],
            [[1, 2, 3], [2, 4, 6], [0, 1, 0]],
        ]
        for index, matrix in enumerate(matrices, start=1):
            print(f"矩阵 {index}: {matrix}")
            print(f"  行列式 = {determinant(matrix):.6f}")
        print("2x2 精确值校验:", abs(determinant([[1, 2], [3, 4]]) - (-2.0)) < 1e-9)
        """,
    ),
    _ex(
        "lib-medium-064-matrix-chain",
        "矩阵链乘：区间动态规划",
        "用区间 DP 找出矩阵连乘的最少标量乘法次数，并递归还原加括号顺序。",
        ["dynamic-programming", "matrices", "algorithms"],
        """
        def matrix_chain(dimensions):
            count = len(dimensions) - 1
            costs = [[0] * count for _ in range(count)]
            splits = [[0] * count for _ in range(count)]

            for length in range(2, count + 1):
                for start in range(count - length + 1):
                    end = start + length - 1
                    costs[start][end] = float("inf")
                    for middle in range(start, end):
                        candidate = (
                            costs[start][middle]
                            + costs[middle + 1][end]
                            + dimensions[start] * dimensions[middle + 1] * dimensions[end + 1]
                        )
                        if candidate < costs[start][end]:
                            costs[start][end] = candidate
                            splits[start][end] = middle

            def build(start, end):
                if start == end:
                    return f"A{start + 1}"
                middle = splits[start][end]
                return f"({build(start, middle)} × {build(middle + 1, end)})"

            return costs[0][count - 1], build(0, count - 1)

        dimensions = [40, 20, 30, 10, 30]
        cost, order = matrix_chain(dimensions)
        print("矩阵尺寸:", dimensions)
        print("矩阵数量:", len(dimensions) - 1)
        print("最少乘法次数:", cost)
        print("最优顺序:", order)
        print("平凡情况:", matrix_chain([10, 20]))
        """,
    ),
    _ex(
        "lib-medium-065-median-stream",
        "数据流中位数：双堆维护",
        "用大顶堆保存较小的一半、小顶堆保存较大的一半，每次插入后快速得到中位数。",
        ["heapq", "data-streams", "median"],
        """
        import heapq

        class MedianFinder:
            def __init__(self):
                self.lower = []
                self.higher = []

            def add(self, value):
                heapq.heappush(self.lower, -value)
                heapq.heappush(self.higher, -heapq.heappop(self.lower))
                if len(self.higher) > len(self.lower):
                    heapq.heappush(self.lower, -heapq.heappop(self.higher))

            def median(self):
                if not self.lower:
                    return None
                if len(self.lower) > len(self.higher):
                    return float(-self.lower[0])
                return (-self.lower[0] + self.higher[0]) / 2

        finder = MedianFinder()
        for value in (5, 15, 1, 3, 8, 7, 9, 10):
            finder.add(value)
            print(
                f"加入 {value:>2} -> 中位数 {finder.median():>5.1f} "
                f"| lower={[-item for item in finder.lower]} higher={finder.higher}"
            )

        print("最终中位数:", finder.median())
        print("堆大小:", len(finder.lower), len(finder.higher))
        """,
    ),
)
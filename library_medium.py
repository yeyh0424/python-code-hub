"""Fifty intermediate Python examples for the public library.

The examples use only the standard library and keep every run short enough for
the browser kernel.  They focus on algorithms, data handling and object design.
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


MEDIUM_EXAMPLES = (
    _ex(
        "lib-medium-001-caesar-cipher",
        "凯撒密码：加密与解密",
        "实现保留大小写和标点的凯撒位移密码，并用相反位移还原原文。",
        ["strings", "functions", "algorithms"],
        """
        def caesar(text, shift):
            result = []
            for character in text:
                if character.isalpha():
                    base = ord("A") if character.isupper() else ord("a")
                    shifted = (ord(character) - base + shift) % 26
                    result.append(chr(base + shifted))
                else:
                    result.append(character)
            return "".join(result)

        message = "Attack at dawn!"
        encrypted = caesar(message, 3)
        print("原文:", message)
        print("密文:", encrypted)
        print("还原:", caesar(encrypted, -3))
        """,
    ),
    _ex(
        "lib-medium-002-group-anagrams",
        "变位词分组：排序后的键",
        "把字母相同但顺序不同的单词归为一组，使用排序后的字符串作为字典键。",
        ["dicts", "strings", "sorting"],
        """
        words = ["listen", "silent", "enlist", "google", "gooegl", "cat", "act"]
        groups = {}
        for word in words:
            key = "".join(sorted(word))
            groups.setdefault(key, []).append(word)

        for key in sorted(groups):
            print(f"{key}: {groups[key]}")
        print("组数:", len(groups))
        """,
    ),
    _ex(
        "lib-medium-003-run-length-encoding",
        "游程编码：压缩连续字符",
        "把连续重复字符编码为字符和次数，并实现对应的解码过程。",
        ["strings", "algorithms", "iterators"],
        """
        def encode(text):
            if not text:
                return []
            pairs = []
            current, count = text[0], 1
            for character in text[1:]:
                if character == current:
                    count += 1
                else:
                    pairs.append((current, count))
                    current, count = character, 1
            pairs.append((current, count))
            return pairs

        def decode(pairs):
            return "".join(character * count for character, count in pairs)

        original = "aaabbbccccd"
        encoded = encode(original)
        print("原文:", original)
        print("编码:", encoded)
        print("解码:", decode(encoded))
        print("压缩率:", f"{len(encoded) / len(original):.2f}")
        """,
    ),
    _ex(
        "lib-medium-004-lru-cache",
        "LRU 缓存：OrderedDict 实现",
        "使用 OrderedDict 维护访问顺序，在容量满时淘汰最久未使用的键。",
        ["classes", "collections", "algorithms"],
        """
        from collections import OrderedDict

        class LRUCache:
            def __init__(self, capacity):
                self.capacity = capacity
                self.data = OrderedDict()

            def get(self, key):
                if key not in self.data:
                    return None
                self.data.move_to_end(key)
                return self.data[key]

            def put(self, key, value):
                if key in self.data:
                    self.data.move_to_end(key)
                elif len(self.data) >= self.capacity:
                    self.data.popitem(last=False)
                self.data[key] = value

        cache = LRUCache(3)
        for key, value in [("a", 1), ("b", 2), ("c", 3)]:
            cache.put(key, value)
        print("读取 a:", cache.get("a"))
        cache.put("d", 4)
        print("缓存键:", list(cache.data))
        print("读取 b:", cache.get("b"))
        print("读取 d:", cache.get("d"))
        """,
    ),
    _ex(
        "lib-medium-005-matrix-multiply",
        "矩阵乘法：三层循环的推导式",
        "用嵌套推导式实现二维矩阵乘法，并验证结果维度。",
        ["lists", "math", "algorithms"],
        """
        def multiply(left, right):
            rows = len(left)
            columns = len(right[0])
            inner = len(right)
            return [
                [
                    sum(left[row][k] * right[k][column] for k in range(inner))
                    for column in range(columns)
                ]
                for row in range(rows)
            ]

        first = [[1, 2, 3], [4, 5, 6]]
        second = [[7, 8], [9, 10], [11, 12]]
        result = multiply(first, second)

        print("矩阵 A:", first)
        print("矩阵 B:", second)
        for row in result:
            print("结果行:", row)
        print("结果维度:", len(result), "x", len(result[0]))
        """,
    ),
    _ex(
        "lib-medium-006-transpose-matrix",
        "矩阵转置：使用 zip 解包",
        "用 zip(*matrix) 快速转置二维矩阵，并处理不规则行。",
        ["lists", "iterators", "algorithms"],
        """
        matrix = [
            [1, 2, 3],
            [4, 5, 6],
        ]
        transposed = [list(row) for row in zip(*matrix)]
        print("原矩阵:", matrix)
        print("转置后:", transposed)

        jagged = [[1, 2], [3, 4, 5]]
        safe_transpose = [
            [row[column] for row in jagged if column < len(row)]
            for column in range(max(map(len, jagged)))
        ]
        print("不规则矩阵转置:", safe_transpose)
        """,
    ),
    _ex(
        "lib-medium-007-flatten-nested",
        "递归展平嵌套列表",
        "用递归生成器把任意深度的列表和元组展开为一维序列。",
        ["recursion", "generators", "lists"],
        """
        def flatten(items):
            for item in items:
                if isinstance(item, (list, tuple)):
                    yield from flatten(item)
                else:
                    yield item

        nested = [1, [2, [3, 4], 5], (6, 7), [[8], 9]]
        flattened = list(flatten(nested))
        print("嵌套结构:", nested)
        print("展平结果:", flattened)
        print("元素个数:", len(flattened))
        print("元素和:", sum(flattened))
        """,
    ),
    _ex(
        "lib-medium-008-merge-intervals",
        "合并区间：排序后扫描",
        "对区间按起点排序，再合并所有重叠或相邻的区间。",
        ["sorting", "lists", "algorithms"],
        """
        def merge_intervals(intervals):
            if not intervals:
                return []
            ordered = sorted(intervals)
            merged = [list(ordered[0])]
            for start, end in ordered[1:]:
                if start <= merged[-1][1]:
                    merged[-1][1] = max(merged[-1][1], end)
                else:
                    merged.append([start, end])
            return merged

        intervals = [(1, 3), (2, 6), (8, 10), (9, 12), (15, 18)]
        print("原区间:", intervals)
        print("合并后:", merge_intervals(intervals))
        print("合并后数量:", len(merge_intervals(intervals)))
        """,
    ),
    _ex(
        "lib-medium-009-two-sum",
        "两数之和：哈希表一次遍历",
        "使用字典记录已访问数字，在一次遍历中找到和为目标值的两个索引。",
        ["dicts", "search", "algorithms"],
        """
        def two_sum(numbers, target):
            seen = {}
            for index, value in enumerate(numbers):
                need = target - value
                if need in seen:
                    return seen[need], index
                seen[value] = index
            return None

        numbers = [2, 7, 11, 15, 3, 6]
        for target in (9, 18, 100):
            result = two_sum(numbers, target)
            if result is None:
                print(f"目标 {target}: 无解")
            else:
                left, right = result
                print(f"目标 {target}: 索引 {left} + {right} 的值 {numbers[left]} + {numbers[right]}")
        """,
    ),
    _ex(
        "lib-medium-010-sliding-window-max",
        "滑动窗口最大值：单调队列",
        "使用 deque 维护递减索引队列，在每个窗口内以 O(1) 均摊时间取最大值。",
        ["collections", "algorithms", "lists"],
        """
        from collections import deque

        def window_maximum(numbers, size):
            queue = deque()
            result = []
            for index, value in enumerate(numbers):
                while queue and queue[0] <= index - size:
                    queue.popleft()
                while queue and numbers[queue[-1]] <= value:
                    queue.pop()
                queue.append(index)
                if index >= size - 1:
                    result.append(numbers[queue[0]])
            return result

        numbers = [1, 3, -1, -3, 5, 3, 6, 7]
        print("数组:", numbers)
        for size in (3, 4):
            print(f"窗口 {size}:", window_maximum(numbers, size))
        """,
    ),
    _ex(
        "lib-medium-011-binary-tree-traversal",
        "二叉树遍历：前序、中序与层序",
        "构建一棵二叉搜索树，分别输出前序、中序和层序遍历结果。",
        ["trees", "recursion", "classes"],
        """
        class Node:
            def __init__(self, value, left=None, right=None):
                self.value = value
                self.left = left
                self.right = right

        root = Node(
            8,
            Node(3, Node(1), Node(6, Node(4), Node(7))),
            Node(10, None, Node(14, Node(13))),
        )

        def preorder(node):
            if node is None:
                return []
            return [node.value] + preorder(node.left) + preorder(node.right)

        def inorder(node):
            if node is None:
                return []
            return inorder(node.left) + [node.value] + inorder(node.right)

        def level_order(start):
            if start is None:
                return []
            queue, values = [start], []
            while queue:
                node = queue.pop(0)
                values.append(node.value)
                if node.left:
                    queue.append(node.left)
                if node.right:
                    queue.append(node.right)
            return values

        print("前序:", preorder(root))
        print("中序:", inorder(root))
        print("层序:", level_order(root))
        """,
    ),
    _ex(
        "lib-medium-012-reverse-linked-list",
        "反转链表：三指针迭代",
        "用上一个节点、当前节点和下一个节点三个指针，原地反转单链表。",
        ["linked-list", "classes", "algorithms"],
        """
        class Node:
            def __init__(self, value, next_node=None):
                self.value = value
                self.next = next_node

        def build(values):
            head = None
            for value in reversed(values):
                head = Node(value, head)
            return head

        def reverse(head):
            previous = None
            while head is not None:
                following = head.next
                head.next = previous
                previous = head
                head = following
            return previous

        def to_list(head):
            values = []
            while head is not None:
                values.append(head.value)
                head = head.next
            return values

        head = build([1, 2, 3, 4, 5])
        print("原链表:", to_list(head))
        print("反转后:", to_list(reverse(head)))
        """,
    ),
    _ex(
        "lib-medium-013-balanced-brackets",
        "括号匹配：栈的应用",
        "用栈检查圆括号、方括号和花括号是否成对且嵌套顺序正确。",
        ["stacks", "strings", "algorithms"],
        """
        def is_balanced(text):
            pairs = {")": "(", "]": "[", "}": "{"}
            stack = []
            for character in text:
                if character in "([{":
                    stack.append(character)
                elif character in pairs:
                    if not stack or stack.pop() != pairs[character]:
                        return False
            return not stack

        samples = ["([]{})", "([)]", "((()))", "{[}"]
        for sample in samples:
            result = "平衡" if is_balanced(sample) else "不平衡"
            print(f"{sample:<8} {result}")
        """,
    ),
    _ex(
        "lib-medium-014-queue-two-stacks",
        "用两个栈实现队列",
        "使用输入栈和输出栈，以均摊 O(1) 的代价实现先进先出队列。",
        ["stacks", "classes", "algorithms"],
        """
        class QueueWithStacks:
            def __init__(self):
                self.inbox = []
                self.outbox = []

            def enqueue(self, value):
                self.inbox.append(value)

            def dequeue(self):
                if not self.outbox:
                    while self.inbox:
                        self.outbox.append(self.inbox.pop())
                if not self.outbox:
                    raise IndexError("队列为空")
                return self.outbox.pop()

            def __len__(self):
                return len(self.inbox) + len(self.outbox)

        queue = QueueWithStacks()
        for value in ["A", "B", "C"]:
            queue.enqueue(value)
        print("出队:", queue.dequeue())
        queue.enqueue("D")
        print("剩余长度:", len(queue))
        print("依次出队:", [queue.dequeue() for _ in range(3)])
        """,
    ),
    _ex(
        "lib-medium-015-graph-bfs",
        "图的广度优先搜索与最短跳数",
        "使用队列逐层遍历无向图，并计算起点到各节点的最短边数。",
        ["graphs", "collections", "algorithms"],
        """
        from collections import deque

        graph = {
            "A": ["B", "C"],
            "B": ["A", "D", "E"],
            "C": ["A", "F"],
            "D": ["B"],
            "E": ["B", "F"],
            "F": ["C", "E"],
        }

        def bfs(start):
            distances = {start: 0}
            queue = deque([start])
            order = []
            while queue:
                node = queue.popleft()
                order.append(node)
                for neighbor in graph[node]:
                    if neighbor not in distances:
                        distances[neighbor] = distances[node] + 1
                        queue.append(neighbor)
            return order, distances

        order, distances = bfs("A")
        print("访问顺序:", order)
        for node in sorted(distances):
            print(f"A -> {node}: {distances[node]} 跳")
        """,
    ),
    _ex(
        "lib-medium-016-graph-dfs",
        "图的深度优先搜索与路径",
        "用递归 DFS 找出从起点到终点的路径，并记录访问顺序。",
        ["graphs", "recursion", "algorithms"],
        """
        graph = {
            "A": ["B", "C"],
            "B": ["D", "E"],
            "C": ["F"],
            "D": [],
            "E": ["F"],
            "F": [],
        }

        def dfs(node, target, path, visited):
            path.append(node)
            if node == target:
                return True
            visited.add(node)
            for neighbor in graph[node]:
                if neighbor not in visited and dfs(neighbor, target, path, visited):
                    return True
            path.pop()
            return False

        path = []
        found = dfs("A", "F", path, set())
        print("是否找到:", found)
        print("路径:", " -> ".join(path))
        print("路径长度:", len(path) - 1)
        """,
    ),
    _ex(
        "lib-medium-017-dijkstra",
        "Dijkstra 最短路径",
        "用优先队列处理带权有向图，计算起点到所有节点的最短距离。",
        ["graphs", "algorithms", "heapq"],
        """
        import heapq

        graph = {
            "A": {"B": 4, "C": 2},
            "B": {"C": 5, "D": 10},
            "C": {"E": 3},
            "D": {"F": 11},
            "E": {"D": 4},
            "F": {},
        }

        def dijkstra(start):
            distances = {node: float("inf") for node in graph}
            distances[start] = 0
            queue = [(0, start)]
            while queue:
                distance, node = heapq.heappop(queue)
                if distance > distances[node]:
                    continue
                for neighbor, weight in graph[node].items():
                    candidate = distance + weight
                    if candidate < distances[neighbor]:
                        distances[neighbor] = candidate
                        heapq.heappush(queue, (candidate, neighbor))
            return distances

        for node, distance in sorted(dijkstra("A").items()):
            print(f"A -> {node}: {distance}")
        """,
    ),
    _ex(
        "lib-medium-018-topological-sort",
        "拓扑排序：课程先修关系",
        "使用入度和队列实现 Kahn 算法，给出一组可行的课程学习顺序。",
        ["graphs", "algorithms", "collections"],
        """
        from collections import defaultdict, deque

        prerequisites = {
            "数据结构": [],
            "Python": [],
            "算法": ["数据结构", "Python"],
            "数据库": ["数据结构"],
            "机器学习": ["算法", "数据库"],
            "项目实践": ["机器学习"],
        }
        children = defaultdict(list)
        indegree = {course: len(requires) for course, requires in prerequisites.items()}
        for course, requires in prerequisites.items():
            for requirement in requires:
                children[requirement].append(course)

        queue = deque(course for course, degree in indegree.items() if degree == 0)
        order = []
        while queue:
            course = queue.popleft()
            order.append(course)
            for child in children[course]:
                indegree[child] -= 1
                if indegree[child] == 0:
                    queue.append(child)

        print("学习顺序:", " -> ".join(order))
        print("是否覆盖全部课程:", len(order) == len(prerequisites))
        """,
    ),
    _ex(
        "lib-medium-019-union-find",
        "并查集：连通分量与朋友圈",
        "用路径压缩和按秩合并维护集合，统计社交网络中的朋友圈数量。",
        ["graphs", "classes", "algorithms"],
        """
        class UnionFind:
            def __init__(self, size):
                self.parent = list(range(size))
                self.rank = [0] * size
                self.count = size

            def find(self, node):
                while self.parent[node] != node:
                    self.parent[node] = self.parent[self.parent[node]]
                    node = self.parent[node]
                return node

            def union(self, first, second):
                root_a, root_b = self.find(first), self.find(second)
                if root_a == root_b:
                    return False
                if self.rank[root_a] < self.rank[root_b]:
                    root_a, root_b = root_b, root_a
                self.parent[root_b] = root_a
                if self.rank[root_a] == self.rank[root_b]:
                    self.rank[root_a] += 1
                self.count -= 1
                return True

        friends = UnionFind(6)
        for first, second in [(0, 1), (1, 2), (3, 4), (5, 5)]:
            friends.union(first, second)
        print("朋友圈数量:", friends.count)
        print("0 和 2 是否连通:", friends.find(0) == friends.find(2))
        print("0 和 3 是否连通:", friends.find(0) == friends.find(3))
        print("合并 2 和 3:", friends.union(2, 3), "剩余组数:", friends.count)
        """,
    ),
    _ex(
        "lib-medium-020-knapsack",
        "0/1 背包：动态规划",
        "在容量限制下选择物品，使总价值最大，并输出最优价值和选择结果。",
        ["dp", "algorithms", "lists"],
        """
        items = [
            ("帐篷", 5, 10),
            ("水壶", 2, 4),
            ("相机", 3, 7),
            ("食物", 4, 8),
        ]
        capacity = 8

        def knapsack(entries, limit):
            dp = [0] * (limit + 1)
            for _, weight, value in entries:
                for current in range(limit, weight - 1, -1):
                    dp[current] = max(dp[current], dp[current - weight] + value)
            return dp[limit]

        best = knapsack(items, capacity)
        print("容量:", capacity)
        for name, weight, value in items:
            print(f"{name}: 重量 {weight}, 价值 {value}")
        print("最大价值:", best)

        choices = []
        remaining = capacity
        for name, weight, value in reversed(items):
            without = knapsack(items[:items.index((name, weight, value))], remaining)
            with_item = knapsack(items[:items.index((name, weight, value))], remaining - weight) + value
            if remaining >= weight and with_item > without:
                choices.append(name)
                remaining -= weight
        print("一种选择:", choices)
        """,
    ),
    _ex(
        "lib-medium-021-longest-common-subsequence",
        "最长公共子序列",
        "用二维动态规划求两个字符串的最长公共子序列长度，并回溯出具体序列。",
        ["dp", "strings", "algorithms"],
        """
        def longest_common_subsequence(first, second):
            rows, columns = len(first), len(second)
            table = [[0] * (columns + 1) for _ in range(rows + 1)]
            for row in range(1, rows + 1):
                for column in range(1, columns + 1):
                    if first[row - 1] == second[column - 1]:
                        table[row][column] = table[row - 1][column - 1] + 1
                    else:
                        table[row][column] = max(
                            table[row - 1][column], table[row][column - 1]
                        )

            sequence = []
            row, column = rows, columns
            while row and column:
                if first[row - 1] == second[column - 1]:
                    sequence.append(first[row - 1])
                    row -= 1
                    column -= 1
                elif table[row - 1][column] >= table[row][column - 1]:
                    row -= 1
                else:
                    column -= 1
            return table[rows][columns], "".join(reversed(sequence))

        first = "ABCBDAB"
        second = "BDCABA"
        length, sequence = longest_common_subsequence(first, second)
        print("字符串 1:", first)
        print("字符串 2:", second)
        print("LCS 长度:", length)
        print("LCS:", sequence)
        """,
    ),
    _ex(
        "lib-medium-022-edit-distance",
        "编辑距离：增删改的最小代价",
        "使用动态规划计算把一个单词变成另一个单词所需的最少操作次数。",
        ["dp", "strings", "algorithms"],
        """
        def edit_distance(source, target):
            rows, columns = len(source), len(target)
            table = [[0] * (columns + 1) for _ in range(rows + 1)]
            for row in range(rows + 1):
                table[row][0] = row
            for column in range(columns + 1):
                table[0][column] = column

            for row in range(1, rows + 1):
                for column in range(1, columns + 1):
                    if source[row - 1] == target[column - 1]:
                        replace_cost = 0
                    else:
                        replace_cost = 1
                    table[row][column] = min(
                        table[row - 1][column] + 1,
                        table[row][column - 1] + 1,
                        table[row - 1][column - 1] + replace_cost,
                    )
            return table[rows][columns]

        pairs = [("kitten", "sitting"), ("flaw", "lawn"), ("python", "python")]
        for source, target in pairs:
            distance = edit_distance(source, target)
            print(f"{source!r} -> {target!r}: {distance} 次操作")
        """,
    ),
    _ex(
        "lib-medium-023-coin-change",
        "零钱兑换：最少硬币数",
        "用完全背包动态规划计算凑出目标金额所需的最少硬币数量。",
        ["dp", "algorithms", "numbers"],
        """
        def coin_change(coins, amount):
            impossible = amount + 1
            dp = [0] + [impossible] * amount
            for current in range(1, amount + 1):
                for coin in coins:
                    if coin <= current:
                        dp[current] = min(dp[current], dp[current - coin] + 1)
            return -1 if dp[amount] == impossible else dp[amount]

        coins = [1, 3, 4]
        for amount in (6, 8, 11):
            print(f"金额 {amount}: {coin_change(coins, amount)} 枚硬币")

        print("无法凑出示例:", coin_change([2], 3))
        print("解释: 金额为奇数且只有 2 元硬币时无解。")
        """,
    ),
    _ex(
        "lib-medium-024-longest-increasing-subsequence",
        "最长递增子序列：二分优化",
        "使用 bisect_left 维护每个长度对应的最小结尾值，在 O(n log n) 内求长度。",
        ["dp", "algorithms", "bisect"],
        """
        from bisect import bisect_left

        def lis_length(numbers):
            tails = []
            for number in numbers:
                position = bisect_left(tails, number)
                if position == len(tails):
                    tails.append(number)
                else:
                    tails[position] = number
            return len(tails)

        samples = [
            [10, 9, 2, 5, 3, 7, 101, 18],
            [0, 8, 4, 12, 2, 10, 6, 14],
            [5, 4, 3, 2, 1],
        ]
        for numbers in samples:
            print(f"{numbers} -> 长度 {lis_length(numbers)}")
        """,
    ),
    _ex(
        "lib-medium-025-kmp-search",
        "KMP 字符串搜索",
        "构建前缀函数，在线性时间内找出模式串在文本中的所有起始位置。",
        ["strings", "search", "algorithms"],
        """
        def prefix_function(pattern):
            table = [0] * len(pattern)
            length = 0
            for index in range(1, len(pattern)):
                while length and pattern[index] != pattern[length]:
                    length = table[length - 1]
                if pattern[index] == pattern[length]:
                    length += 1
                table[index] = length
            return table

        def search(text, pattern):
            if not pattern:
                return []
            table = prefix_function(pattern)
            matches = []
            length = 0
            for index, character in enumerate(text):
                while length and character != pattern[length]:
                    length = table[length - 1]
                if character == pattern[length]:
                    length += 1
                if length == len(pattern):
                    matches.append(index - len(pattern) + 1)
                    length = table[length - 1]
            return matches

        text = "ababcababcabc"
        pattern = "abc"
        print("文本:", text)
        print("模式:", pattern)
        print("匹配起点:", search(text, pattern))
        print("前缀函数:", prefix_function(pattern))
        """,
    ),
    _ex(
        "lib-medium-026-group-by-length",
        "按长度分组：defaultdict 应用",
        "使用 defaultdict 把单词按长度分组，并按长度排序输出每组内容。",
        ["collections", "dicts", "strings"],
        """
        from collections import defaultdict

        words = ["python", "go", "rust", "java", "c", "swift", "kotlin", "r"]
        groups = defaultdict(list)
        for word in words:
            groups[len(word)].append(word)

        for length in sorted(groups):
            print(f"{length} 个字母: {groups[length]}")
        print("最长单词长度:", max(groups))
        print("最短单词长度:", min(groups))
        """,
    ),
    _ex(
        "lib-medium-027-pivot-table",
        "透视表：按地区与产品汇总",
        "从订单记录构建二维透视表，计算每个地区、每种产品的销售总额。",
        ["dicts", "data", "loops"],
        """
        orders = [
            {"region": "华东", "product": "键盘", "amount": 299},
            {"region": "华东", "product": "鼠标", "amount": 129},
            {"region": "华北", "product": "键盘", "amount": 358},
            {"region": "华北", "product": "键盘", "amount": 199},
            {"region": "华南", "product": "显示器", "amount": 899},
        ]
        regions = sorted({order["region"] for order in orders})
        products = sorted({order["product"] for order in orders})
        table = {region: {product: 0 for product in products} for region in regions}
        for order in orders:
            table[order["region"]][order["product"]] += order["amount"]

        header = "地区".ljust(8) + "".join(product.rjust(8) for product in products)
        print(header)
        totals = {product: 0 for product in products}
        for region in regions:
            row = region.ljust(8)
            for product in products:
                amount = table[region][product]
                totals[product] += amount
                row += str(amount).rjust(8)
            print(row)
        print("合计".ljust(8) + "".join(str(totals[product]).rjust(8) for product in products))
        """,
    ),
    _ex(
        "lib-medium-028-csv-sales-report",
        "CSV 销售报表：汇总与排序",
        "从 CSV 文本读取订单，按销售员汇总金额并输出排行榜。",
        ["csv", "data", "sorting"],
        """
        import csv
        from collections import defaultdict
        from io import StringIO

        raw = '''salesperson,product,quantity,price
        Alice,键盘,2,299
        Bob,鼠标,5,129
        Alice,显示器,1,899
        Bob,键盘,1,299
        Carol,鼠标,3,129
        '''
        totals = defaultdict(float)
        revenue = 0.0
        reader = csv.DictReader(StringIO(raw.strip()))
        for row in reader:
            amount = int(row["quantity"]) * float(row["price"])
            totals[row["salesperson"]] += amount
            revenue += amount

        print("订单数:", reader.line_num - 1)
        print("总销售额:", round(revenue, 2))
        for rank, (person, amount) in enumerate(
            sorted(totals.items(), key=lambda item: -item[1]), start=1
        ):
            print(f"{rank}. {person}: {amount:.2f}")
        """,
    ),
    _ex(
        "lib-medium-029-deep-merge-config",
        "配置深度合并：递归字典",
        "递归合并默认配置与用户配置，保留嵌套字典中未被覆盖的字段。",
        ["dicts", "recursion", "json"],
        """
        import copy
        import json

        defaults = {
            "app": {"name": "demo", "debug": False, "language": "zh-CN"},
            "editor": {"font_size": 14, "theme": "dark"},
            "features": {"comments": True, "fork": True},
        }
        overrides = {
            "app": {"debug": True},
            "editor": {"font_size": 18, "theme": "light"},
            "features": {"beta": True},
        }

        def deep_merge(base, override):
            result = copy.deepcopy(base)
            for key, value in override.items():
                if (
                    key in result
                    and isinstance(result[key], dict)
                    and isinstance(value, dict)
                ):
                    result[key] = deep_merge(result[key], value)
                else:
                    result[key] = copy.deepcopy(value)
            return result

        merged = deep_merge(defaults, overrides)
        print(json.dumps(merged, ensure_ascii=False, indent=2))
        print("默认配置未被修改:", defaults["app"]["debug"] is False)
        """,
    ),
    _ex(
        "lib-medium-030-parse-logs",
        "日志解析：级别统计与慢请求",
        "用正则解析日志行，统计日志级别，并筛出耗时超过阈值的请求。",
        ["regex", "text", "data"],
        """
        import re
        from collections import Counter

        lines = [
            "2026-11-24 09:00:01 INFO GET /api/health 8ms",
            "2026-11-24 09:00:02 WARNING GET /api/library 1200ms",
            "2026-11-24 09:00:03 ERROR POST /api/snippets 45ms",
            "2026-11-24 09:00:04 INFO GET /api/library 32ms",
            "2026-11-24 09:00:05 ERROR POST /api/snippets 950ms",
        ]
        pattern = re.compile(
            r"^(?P<date>\\S+) (?P<time>\\S+) (?P<level>\\w+) "
            r"(?P<method>\\w+) (?P<path>\\S+) (?P<ms>\\d+)ms$"
        )
        levels = Counter()
        slow = []
        for line in lines:
            match = pattern.match(line)
            if not match:
                print("无法解析:", line)
                continue
            record = match.groupdict()
            levels[record["level"]] += 1
            if int(record["ms"]) >= 500:
                slow.append((record["path"], int(record["ms"])))

        print("日志级别:", dict(levels))
        print("慢请求:")
        for path, elapsed in slow:
            print(f"- {path}: {elapsed}ms")
        """,
    ),
    _ex(
        "lib-medium-031-inventory-dataclass",
        "库存管理：dataclass 与属性",
        "使用 dataclass 管理商品库存，并通过属性计算单件总价和低库存商品。",
        ["classes", "dataclasses", "functions"],
        """
        from dataclasses import dataclass, field
        from decimal import Decimal

        @dataclass
        class Product:
            name: str
            price: Decimal
            quantity: int

            @property
            def value(self):
                return self.price * self.quantity

            @property
            def needs_restock(self):
                return self.quantity < 5

        @dataclass
        class Inventory:
            products: list[Product] = field(default_factory=list)

            def add(self, product):
                self.products.append(product)

            @property
            def total_value(self):
                return sum((product.value for product in self.products), Decimal("0"))

            def restock_list(self):
                return [product.name for product in self.products if product.needs_restock]

        inventory = Inventory()
        inventory.add(Product("键盘", Decimal("299.00"), 3))
        inventory.add(Product("鼠标", Decimal("129.00"), 12))
        inventory.add(Product("显示器", Decimal("899.00"), 2))

        for product in inventory.products:
            print(f"{product.name}: {product.quantity} 件，价值 {product.value}")
        print("库存总值:", inventory.total_value)
        print("需要补货:", inventory.restock_list())
        """,
    ),
    _ex(
        "lib-medium-032-shapes-abc",
        "抽象基类：图形面积与周长",
        "使用 ABC 定义图形接口，让矩形和圆形分别实现面积与周长。",
        ["classes", "abstractions", "math"],
        """
        from abc import ABC, abstractmethod
        from math import pi

        class Shape(ABC):
            @abstractmethod
            def area(self):
                raise NotImplementedError

            @abstractmethod
            def perimeter(self):
                raise NotImplementedError

            def describe(self):
                return (
                    f"{type(self).__name__}: "
                    f"面积 {self.area():.2f}, 周长 {self.perimeter():.2f}"
                )

        class Rectangle(Shape):
            def __init__(self, width, height):
                self.width = width
                self.height = height

            def area(self):
                return self.width * self.height

            def perimeter(self):
                return 2 * (self.width + self.height)

        class Circle(Shape):
            def __init__(self, radius):
                self.radius = radius

            def area(self):
                return pi * self.radius ** 2

            def perimeter(self):
                return 2 * pi * self.radius

        shapes = [Rectangle(4, 3), Circle(2.5)]
        for shape in shapes:
            print(shape.describe())
        print("总面积:", round(sum(shape.area() for shape in shapes), 2))
        """,
    ),
    _ex(
        "lib-medium-033-vector-operators",
        "向量类：运算符重载",
        "为二维向量实现加法、数乘、点积、长度和字符串表示，体验运算符重载。",
        ["classes", "math", "operators"],
        """
        from dataclasses import dataclass
        from math import hypot

        @dataclass
        class Vector:
            x: float
            y: float

            def __add__(self, other):
                return Vector(self.x + other.x, self.y + other.y)

            def __sub__(self, other):
                return Vector(self.x - other.x, self.y - other.y)

            def __mul__(self, scalar):
                return Vector(self.x * scalar, self.y * scalar)

            def dot(self, other):
                return self.x * other.x + self.y * other.y

            def length(self):
                return hypot(self.x, self.y)

            def __repr__(self):
                return f"Vector({self.x}, {self.y})"

        first = Vector(3, 4)
        second = Vector(1, 2)
        print("a:", first)
        print("b:", second)
        print("a + b:", first + second)
        print("a - b:", first - second)
        print("a * 2:", first * 2)
        print("点积:", first.dot(second))
        print("a 的长度:", first.length())
        """,
    ),
    _ex(
        "lib-medium-034-protocol-duck-typing",
        "Protocol：结构化鸭子类型",
        "用 typing.Protocol 描述可渲染对象，不依赖继承也能统一处理不同类。",
        ["classes", "typing", "functions"],
        """
        from typing import Protocol

        class Renderable(Protocol):
            def render(self) -> str:
                ...

        class TextLabel:
            def __init__(self, text):
                self.text = text

            def render(self):
                return f"[文本] {self.text}"

        class ProgressBar:
            def __init__(self, percent):
                self.percent = percent

            def render(self):
                filled = int(self.percent / 10)
                return f"[进度] {'#' * filled}{'.' * (10 - filled)} {self.percent}%"

        class NumberBadge:
            def __init__(self, value):
                self.value = value

            def render(self):
                return f"[数字] {self.value:03d}"

        def render_all(items: list[Renderable]):
            return [item.render() for item in items]

        widgets = [TextLabel("构建完成"), ProgressBar(70), NumberBadge(7)]
        for line in render_all(widgets):
            print(line)
        print("控件数量:", len(widgets))
        """,
    ),
    _ex(
        "lib-medium-035-custom-iterator",
        "自定义迭代器：倒计时与重置",
        "实现 __iter__ 和 __next__，让自定义对象可以直接用于 for 循环和 next。",
        ["iterators", "classes", "generators"],
        """
        class Countdown:
            def __init__(self, start):
                self.start = start
                self.current = start

            def __iter__(self):
                return self

            def __next__(self):
                if self.current <= 0:
                    raise StopIteration
                value = self.current
                self.current -= 1
                return value

            def reset(self):
                self.current = self.start

        countdown = Countdown(4)
        print("for 循环:", [value for value in countdown])
        countdown.reset()
        print("next 调用:", next(countdown))
        print("next 调用:", next(countdown))
        print("剩余值:", list(countdown))
        try:
            next(countdown)
        except StopIteration:
            print("迭代结束")
        """,
    ),
    _ex(
        "lib-medium-036-transaction-context",
        "上下文管理器：事务回滚",
        "使用 @contextmanager 包装数据库式事务，在异常时恢复余额快照。",
        ["context-managers", "errors", "classes"],
        """
        from contextlib import contextmanager

        class Ledger:
            def __init__(self, balance=0):
                self.balance = balance
                self.history = []

            @contextmanager
            def transaction(self, amount):
                snapshot = self.balance
                try:
                    yield self
                    self.balance += amount
                    self.history.append((amount, "成功"))
                except Exception as error:
                    self.balance = snapshot
                    self.history.append((amount, f"回滚: {error}"))
                    print("事务回滚，余额保持:", self.balance)
                    raise

        ledger = Ledger(100)
        with ledger.transaction(50):
            print("事务中余额:", ledger.balance)
        print("事务后余额:", ledger.balance)

        try:
            with ledger.transaction(-20):
                raise ValueError("模拟校验失败")
        except ValueError:
            print("捕获业务异常")
        print("最终余额:", ledger.balance)
        print("历史:", ledger.history)
        """,
    ),
    _ex(
        "lib-medium-037-validated-descriptor",
        "描述符：校验价格与数量",
        "编写数据描述符，在赋值时校验正数，避免商品对象保存非法数值。",
        ["classes", "descriptors", "errors"],
        """
        class PositiveNumber:
            def __set_name__(self, owner, name):
                self.name = name

            def __get__(self, instance, owner):
                if instance is None:
                    return self
                return instance.__dict__[self.name]

            def __set__(self, instance, value):
                if not isinstance(value, (int, float)):
                    raise TypeError("必须是数字")
                if value <= 0:
                    raise ValueError("必须大于 0")
                instance.__dict__[self.name] = value

        class Product:
            price = PositiveNumber()
            quantity = PositiveNumber()

            def __init__(self, name, price, quantity):
                self.name = name
                self.price = price
                self.quantity = quantity

            @property
            def total(self):
                return self.price * self.quantity

        product = Product("键盘", 299, 2)
        print("商品:", product.name)
        print("总价:", product.total)

        for field, value in [("price", -1), ("quantity", 0), ("price", "免费")]:
            try:
                setattr(product, field, value)
            except (TypeError, ValueError) as error:
                print(f"拒绝 {field}={value!r}: {error}")
        """,
    ),
    _ex(
        "lib-medium-038-invoice-property",
        "发票计算：属性组合与格式化",
        "使用属性把明细、折扣、税额和总额组织成只读计算视图。",
        ["classes", "decimal", "dataclasses"],
        """
        from dataclasses import dataclass
        from decimal import Decimal, ROUND_HALF_UP

        @dataclass(frozen=True)
        class LineItem:
            name: str
            unit_price: Decimal
            quantity: int

            @property
            def subtotal(self):
                return self.unit_price * self.quantity

        class Invoice:
            def __init__(self, items, discount_rate=Decimal("0")):
                self.items = items
                self.discount_rate = discount_rate

            @property
            def subtotal(self):
                return sum((item.subtotal for item in self.items), Decimal("0"))

            @property
            def discount(self):
                return (self.subtotal * self.discount_rate).quantize(
                    Decimal("0.01"), rounding=ROUND_HALF_UP
                )

            @property
            def tax(self):
                taxable = self.subtotal - self.discount
                return (taxable * Decimal("0.06")).quantize(
                    Decimal("0.01"), rounding=ROUND_HALF_UP
                )

            @property
            def total(self):
                return self.subtotal - self.discount + self.tax

        invoice = Invoice(
            [
                LineItem("键盘", Decimal("299.00"), 2),
                LineItem("鼠标", Decimal("129.00"), 1),
            ],
            discount_rate=Decimal("0.10"),
        )
        print(f"小计: {invoice.subtotal}")
        print(f"折扣: {invoice.discount}")
        print(f"税额: {invoice.tax}")
        print(f"总计: {invoice.total}")
        for item in invoice.items:
            print(f"- {item.name} x {item.quantity} = {item.subtotal}")
        """,
    ),
    _ex(
        "lib-medium-039-retry-decorator",
        "带参数的装饰器：失败重试",
        "把重试次数作为装饰器参数，捕获异常并打印每次尝试的状态。",
        ["decorators", "errors", "functions"],
        """
        from functools import wraps

        def retry(times):
            def decorator(function):
                @wraps(function)
                def wrapper(*args, **kwargs):
                    for attempt in range(1, times + 1):
                        try:
                            result = function(*args, **kwargs)
                            print(f"第 {attempt} 次尝试成功")
                            return result
                        except ValueError as error:
                            print(f"第 {attempt} 次尝试失败: {error}")
                    raise RuntimeError(f"{function.__name__} 重试次数用尽")
                return wrapper
            return decorator

        state = {"calls": 0}

        @retry(3)
        def flaky_service():
            state["calls"] += 1
            if state["calls"] < 3:
                raise ValueError("服务暂时不可用")
            return "ok"

        print("结果:", flaky_service())
        print("总调用次数:", state["calls"])
        """,
    ),
    _ex(
        "lib-medium-040-memoization",
        "记忆化：lru_cache 加速递归",
        "使用 functools.lru_cache 缓存斐波那契结果，并查看缓存命中统计。",
        ["decorators", "recursion", "algorithms"],
        """
        from functools import lru_cache

        @lru_cache(maxsize=None)
        def fibonacci(number):
            if number < 2:
                return number
            return fibonacci(number - 1) + fibonacci(number - 2)

        values = [fibonacci(number) for number in range(15)]
        print("前 15 个斐波那契数:", values)
        print("第 50 个:", fibonacci(50))
        info = fibonacci.cache_info()
        print("缓存命中:", info.hits)
        print("缓存未命中:", info.misses)
        print("缓存大小:", info.currsize)
        """,
    ),
    _ex(
        "lib-medium-041-partial-reduce",
        "partial 与 reduce：函数流水线",
        "使用 functools.partial 预设参数，再用 reduce 把多个步骤组合成流水线。",
        ["functional", "functions", "decimal"],
        """
        from decimal import Decimal, ROUND_HALF_UP
        from functools import partial, reduce

        def apply_discount(rate, amount):
            return amount * (Decimal("1") - Decimal(str(rate)))

        def add_tax(rate, amount):
            return amount * (Decimal("1") + Decimal(str(rate)))

        def money(amount):
            return amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        pipeline = [
            partial(apply_discount, "0.15"),
            partial(add_tax, "0.06"),
            money,
        ]
        amount = reduce(lambda value, step: step(value), pipeline, Decimal("599"))
        print("原价: 599.00")
        print("折扣后加税:", amount)

        numbers = [1, 2, 3, 4, 5]
        product = reduce(lambda left, right: left * right, numbers)
        print("1 到 5 的乘积:", product)
        """,
    ),
    _ex(
        "lib-medium-042-generator-pipeline",
        "生成器流水线：过滤、转换与汇总",
        "把多个生成器串联成数据处理流水线，逐步筛选活跃用户并计算金额。",
        ["generators", "data", "iterators"],
        """
        orders = [
            {"user": "Ada", "amount": 120, "active": True},
            {"user": "Bob", "amount": 45, "active": False},
            {"user": "Cara", "amount": 300, "active": True},
            {"user": "Dan", "amount": 15, "active": True},
        ]

        def active_orders(records):
            for record in records:
                if record["active"]:
                    yield record

        def with_shipping(records):
            for record in records:
                yield {**record, "total": record["amount"] + 10}

        def only_large(records, minimum):
            for record in records:
                if record["total"] >= minimum:
                    yield record

        pipeline = only_large(with_shipping(active_orders(orders)), 100)
        selected = list(pipeline)
        print("筛选出的订单:")
        for record in selected:
            print(f"- {record['user']}: {record['total']}")
        print("合计:", sum(record["total"] for record in selected))
        """,
    ),
    _ex(
        "lib-medium-043-defaultdict-summary",
        "订单汇总：defaultdict 与排序",
        "按客户汇总订单金额和件数，再按金额排序生成客户榜单。",
        ["collections", "dicts", "data"],
        """
        from collections import defaultdict

        orders = [
            ("Ada", 120.0, 2),
            ("Bob", 45.5, 1),
            ("Ada", 80.0, 1),
            ("Cara", 300.0, 3),
            ("Bob", 60.0, 2),
            ("Cara", 25.0, 1),
        ]

        amounts = defaultdict(float)
        items = defaultdict(int)
        for customer, amount, count in orders:
            amounts[customer] += amount
            items[customer] += count

        ranking = sorted(amounts.items(), key=lambda item: (-item[1], item[0]))
        print("客户榜单:")
        for rank, (customer, amount) in enumerate(ranking, start=1):
            print(f"{rank}. {customer}: 金额 {amount:.2f}, {items[customer]} 件")
        print("总金额:", round(sum(amounts.values()), 2))
        """,
    ),
    _ex(
        "lib-medium-044-namedtuple-point",
        "namedtuple：带字段名的坐标",
        "使用 namedtuple 表示坐标点，计算中心点、距离和按距离排序的结果。",
        ["collections", "tuples", "math"],
        """
        from collections import namedtuple
        from math import dist

        Point = namedtuple("Point", "x y")
        points = [Point(0, 0), Point(3, 4), Point(-2, 1), Point(6, -3)]
        center = Point(
            sum(point.x for point in points) / len(points),
            sum(point.y for point in points) / len(points),
        )

        print("坐标点:", points)
        print("中心点:", center)
        print("中心保留两位:", center._replace(x=round(center.x, 2), y=round(center.y, 2)))
        ordered = sorted(points, key=lambda point: dist(point, center))
        print("按到中心距离排序:")
        for point in ordered:
            print(f"{point}: {dist(point, center):.2f}")
        """,
    ),
    _ex(
        "lib-medium-045-order-state-machine",
        "订单状态机：合法状态流转",
        "用 Enum 定义订单状态，通过允许表拒绝对非法状态转移。",
        ["classes", "enums", "errors"],
        """
        from dataclasses import dataclass, field
        from enum import Enum

        class State(Enum):
            NEW = "新建"
            PAID = "已支付"
            SHIPPED = "已发货"
            COMPLETED = "已完成"
            CANCELLED = "已取消"

        allowed = {
            State.NEW: {State.PAID, State.CANCELLED},
            State.PAID: {State.SHIPPED, State.CANCELLED},
            State.SHIPPED: {State.COMPLETED},
            State.COMPLETED: set(),
            State.CANCELLED: set(),
        }

        @dataclass
        class Order:
            number: str
            state: State = State.NEW
            history: list = field(default_factory=list)

            def transition(self, target):
                if target not in allowed[self.state]:
                    raise ValueError(
                        f"不能从 {self.state.value} 转到 {target.value}"
                    )
                self.history.append((self.state.value, target.value))
                self.state = target
                return self

        order = Order("ZZ-1024")
        for target in (State.PAID, State.SHIPPED, State.COMPLETED):
            order.transition(target)
            print("当前状态:", order.state.value)
        try:
            order.transition(State.CANCELLED)
        except ValueError as error:
            print("拒绝操作:", error)
        print("流转历史:", order.history)
        """,
    ),
    _ex(
        "lib-medium-046-heap-scheduler",
        "优先队列：heapq 任务调度",
        "使用 heapq 按优先级调度任务，并在优先级相同时按名称稳定排序。",
        ["heapq", "algorithms", "classes"],
        """
        import heapq

        tasks = [
            (3, "编写报告", "下午"),
            (1, "修复线上问题", "立刻"),
            (2, "代码评审", "上午"),
            (1, "回复客户邮件", "10 分钟"),
            (2, "整理文档", "下午"),
        ]
        heapq.heapify(tasks)

        print("调度顺序:")
        while tasks:
            priority, name, note = heapq.heappop(tasks)
            print(f"P{priority} {name} ({note})")

        queue = [(5, "低优先级"), (1, "高优先级")]
        heapq.heappush(queue, (3, "中优先级"))
        print("当前队首:", queue[0])
        print("弹出顺序:", [heapq.heappop(queue)[1] for _ in range(len(queue))])
        """,
    ),
    _ex(
        "lib-medium-047-bisect-insert",
        "bisect：有序插入与分数段",
        "使用 bisect_left 在有序列表中定位插入点，并查找分数对应的等级。",
        ["bisect", "search", "lists"],
        """
        import bisect

        scores = [60, 70, 75, 85, 90]
        for score in (72, 80, 95, 60):
            position = bisect.bisect_left(scores, score)
            scores.insert(position, score)
            print(f"插入 {score} 到索引 {position}, 列表: {scores}")

        thresholds = [60, 70, 80, 90]
        grades = ["D", "C", "B", "A", "S"]
        for score in (59, 60, 75, 85, 95):
            index = bisect.bisect_right(thresholds, score)
            print(f"{score} 分 -> {grades[index]}")
        """,
    ),
    _ex(
        "lib-medium-048-counter-dice",
        "Counter：骰子频率与缺失面",
        "用 Counter 统计骰子点数频率，找出出现最多的点数和缺失的点数。",
        ["collections", "statistics", "random"],
        """
        from collections import Counter
        import random

        rng = random.Random(7)
        rolls = [rng.randint(1, 6) for _ in range(20)]
        counts = Counter(rolls)

        print("投掷结果:", rolls)
        print("频率:", dict(sorted(counts.items())))
        print("出现最多:", counts.most_common(1)[0])
        print("缺失点数:", [value for value in range(1, 7) if value not in counts])
        print("期望次数:", round(len(rolls) / 6, 2))
        """,
    ),
    _ex(
        "lib-medium-049-decimal-invoice",
        "Decimal：含税发票与均摊金额",
        "使用 Decimal 精确计算含税总额，并按人数均摊，展示四舍五入策略。",
        ["decimal", "numbers", "math"],
        """
        from decimal import Decimal, ROUND_HALF_UP

        def money(value):
            return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        items = [
            ("键盘", Decimal("299.00"), 2),
            ("鼠标", Decimal("129.00"), 2),
            ("运费", Decimal("18.50"), 1),
        ]
        subtotal = sum((price * quantity for _, price, quantity in items), Decimal("0"))
        discount = money(subtotal * Decimal("0.05"))
        taxable = subtotal - discount
        tax = money(taxable * Decimal("0.06"))
        total = taxable + tax

        print("小计:", subtotal)
        print("折扣:", discount)
        print("税额:", tax)
        print("实付:", total)
        for people in (2, 3):
            share = money(total / people)
            print(f"{people} 人均摊: {share} (合计 {share * people})")
        """,
    ),
    _ex(
        "lib-medium-050-difflib-review",
        "difflib：比较两版代码片段",
        "使用 unified_diff 展示代码差异，并用 SequenceMatcher 计算相似度。",
        ["difflib", "text", "strings"],
        """
        import difflib

        old = [
            "def greet(name):",
            "    return 'Hello, ' + name",
            "",
            "print(greet('Ada'))",
        ]
        new = [
            "def greet(name, punctuation='!'):",
            "    return f'Hello, {name}{punctuation}'",
            "",
            "print(greet('Ada'))",
            "print(greet('Linus', '?'))",
        ]

        diff = difflib.unified_diff(
            old, new, fromfile="old.py", tofile="new.py", lineterm=""
        )
        print("差异:")
        for line in diff:
            print(line)

        similarity = difflib.SequenceMatcher(None, old, new).ratio()
        print("相似度:", f"{similarity:.2f}")
        print("新增行数:", len(new) - len(old))
        """,
    ),
)
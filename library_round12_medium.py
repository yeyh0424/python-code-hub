"""One hundred additional intermediate examples for the round-12 library.

The families cover data structures, graph traversal, dynamic programming,
sliding windows, interval merging, tries, and backtracking.  Every snippet is
self-contained and prints a small report for its themed dataset.
"""

from __future__ import annotations

from library_round12_common import build_examples, render


def _lru(variant):
    return render(
        """
        from collections import OrderedDict

        class LRUCache:
            def __init__(self, capacity):
                self.capacity = capacity
                self.data = OrderedDict()
                self.hits = 0
                self.misses = 0

            def get(self, key):
                if key not in self.data:
                    self.misses += 1
                    return None
                self.hits += 1
                self.data.move_to_end(key)
                return self.data[key]

            def put(self, key, value):
                if key in self.data:
                    self.data.move_to_end(key)
                self.data[key] = value
                if len(self.data) > self.capacity:
                    evicted, _ = self.data.popitem(last=False)
                    print("淘汰:", evicted)

        cache = LRUCache(__CAPACITY__)
        operations = __OPS__
        for operation, key, value in operations:
            if operation == "get":
                print("get", key, "->", cache.get(key))
            else:
                cache.put(key, value)
                print("put", key, value)
        print("最终缓存:", dict(cache.data))
        print("命中/未命中:", cache.hits, "/", cache.misses)
        """,
        capacity=repr(variant["capacity"]),
        ops=repr(variant["operations"]),
    )


def _bfs(variant):
    return render(
        """
        from collections import deque

        grid = __GRID__
        start = __START__
        goal = __GOAL__
        rows = len(grid)
        columns = len(grid[0])
        queue = deque([(start, 0)])
        seen = {start}
        parent = {start: None}
        found = None
        while queue:
            (row, column), distance = queue.popleft()
            if (row, column) == goal:
                found = distance
                break
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = row + dr, column + dc
                if 0 <= nr < rows and 0 <= nc < columns and grid[nr][nc] != "#" and (nr, nc) not in seen:
                    seen.add((nr, nc))
                    parent[(nr, nc)] = (row, column)
                    queue.append(((nr, nc), distance + 1))
        if found is None:
            print("无法到达终点")
        else:
            path = []
            node = goal
            while node is not None:
                path.append(node)
                node = parent[node]
            path.reverse()
            print("最短距离:", found)
            print("路径:", path)
            print("访问节点数:", len(seen))
        """,
        grid=repr(variant["grid"]),
        start=repr(variant["start"]),
        goal=repr(variant["goal"]),
    )


def _dijkstra(variant):
    return render(
        """
        import heapq

        graph = __GRAPH__
        source = __SOURCE__
        distances = {node: float("inf") for node in graph}
        distances[source] = 0
        queue = [(0, source)]
        while queue:
            distance, node = heapq.heappop(queue)
            if distance > distances[node]:
                continue
            for neighbor, weight in graph[node].items():
                candidate = distance + weight
                if candidate < distances[neighbor]:
                    distances[neighbor] = candidate
                    heapq.heappush(queue, (candidate, neighbor))
        print("源点:", source)
        for node in sorted(distances):
            print(f"{node:<6} {distances[node]}")
        reachable = [value for value in distances.values() if value < float("inf")]
        print("可达节点数:", len(reachable))
        """,
        graph=repr(variant["graph"]),
        source=repr(variant["source"]),
    )


def _topo(variant):
    return render(
        """
        from collections import deque

        graph = __GRAPH__
        indegree = {node: 0 for node in graph}
        for node in graph:
            for neighbor in graph[node]:
                indegree[neighbor] += 1
        starts = [node for node in graph if indegree[node] == 0]
        queue = deque(starts)
        order = []
        while queue:
            node = queue.popleft()
            order.append(node)
            for neighbor in graph[node]:
                indegree[neighbor] -= 1
                if indegree[neighbor] == 0:
                    queue.append(neighbor)
        print("起点:", starts)
        if len(order) != len(graph):
            print("检测到环，无法完成拓扑排序")
        else:
            print("拓扑顺序:", " -> ".join(order))
            print("节点总数:", len(order))
        """,
        graph=repr(variant["graph"]),
    )


def _bst(variant):
    return render(
        """
        class Node:
            def __init__(self, value):
                self.value = value
                self.left = None
                self.right = None

        class BST:
            def __init__(self):
                self.root = None

            def insert(self, value):
                if self.root is None:
                    self.root = Node(value)
                    return
                node = self.root
                while True:
                    if value < node.value:
                        if node.left is None:
                            node.left = Node(value)
                            return
                        node = node.left
                    else:
                        if node.right is None:
                            node.right = Node(value)
                            return
                        node = node.right

            def contains(self, value):
                node = self.root
                while node:
                    if value == node.value:
                        return True
                    node = node.left if value < node.value else node.right
                return False

            def inorder(self):
                result = []
                def walk(node):
                    if node:
                        walk(node.left)
                        result.append(node.value)
                        walk(node.right)
                walk(self.root)
                return result

        tree = BST()
        for value in __VALUES__:
            tree.insert(value)
        ordered = tree.inorder()
        print("中序遍历:", ordered)
        print("包含 __TARGET__:", tree.contains(__TARGET__))
        print("包含 99:", tree.contains(99))
        print("最小值:", ordered[0], "最大值:", ordered[-1])
        """,
        values=repr(variant["values"]),
        target=repr(variant["target"]),
    )


def _heap(variant):
    return render(
        """
        import heapq

        scores = __DATA__
        k = __K__
        top = heapq.nlargest(k, scores)
        smallest = heapq.nsmallest(k, scores)
        heap = list(scores)
        heapq.heapify(heap)
        popped = [heapq.heappop(heap) for _ in range(min(k, len(heap)))]
        print("数据:", scores)
        print(f"最大的 {k} 个:", top)
        print(f"最小的 {k} 个:", smallest)
        print("堆弹出顺序:", popped)
        print("平均值:", round(sum(scores) / len(scores), 2))
        """,
        data=repr(variant["scores"]),
        k=repr(variant["k"]),
    )


def _lcs(variant):
    return render(
        """
        def lcs(left, right):
            rows, columns = len(left), len(right)
            table = [[0] * (columns + 1) for _ in range(rows + 1)]
            for i in range(1, rows + 1):
                for j in range(1, columns + 1):
                    if left[i - 1] == right[j - 1]:
                        table[i][j] = table[i - 1][j - 1] + 1
                    else:
                        table[i][j] = max(table[i - 1][j], table[i][j - 1])
            result = []
            i, j = rows, columns
            while i and j:
                if left[i - 1] == right[j - 1]:
                    result.append(left[i - 1])
                    i -= 1
                    j -= 1
                elif table[i - 1][j] >= table[i][j - 1]:
                    i -= 1
                else:
                    j -= 1
            return table[rows][columns], "".join(reversed(result))

        pairs = __DATA__
        for left, right in pairs:
            length, text = lcs(left, right)
            print(f"{left!r} 与 {right!r}")
            print("  最长公共子序列:", text, "长度:", length)
        """,
        data=repr(variant["pairs"]),
    )


def _edit_distance(variant):
    return render(
        """
        def edit_distance(source, target):
            previous = list(range(len(target) + 1))
            for i, left in enumerate(source, 1):
                current = [i]
                for j, right in enumerate(target, 1):
                    insert = current[j - 1] + 1
                    delete = previous[j] + 1
                    replace = previous[j - 1] + (left != right)
                    current.append(min(insert, delete, replace))
                previous = current
            return previous[-1]

        pairs = __DATA__
        for left, right in pairs:
            distance = edit_distance(left, right)
            ratio = 1 - distance / max(len(left), len(right))
            print(f"{left!r} -> {right!r}: 距离={distance} 相似度={ratio:.0%}")
        """,
        data=repr(variant["pairs"]),
    )


def _knapsack(variant):
    return render(
        """
        def knapsack(items, capacity):
            table = [0] * (capacity + 1)
            for weight, value, name in items:
                for current in range(capacity, weight - 1, -1):
                    candidate = table[current - weight] + value
                    if candidate > table[current]:
                        table[current] = candidate
            return table[capacity]

        items = __ITEMS__
        capacity = __CAPACITY__
        best = knapsack(items, capacity)
        print("物品:", items)
        print("容量:", capacity, "最大价值:", best)
        print("单位重量价值排序:")
        for weight, value, name in sorted(items, key=lambda item: -item[1] / item[0]):
            print(f"  {name:<8} 重量={weight} 价值={value}")
        """,
        items=repr(variant["items"]),
        capacity=repr(variant["capacity"]),
    )


def _coin_change(variant):
    return render(
        """
        def min_coins(coins, amount):
            unreachable = amount + 1
            table = [0] + [unreachable] * amount
            for value in range(1, amount + 1):
                for coin in coins:
                    if coin <= value:
                        table[value] = min(table[value], table[value - coin] + 1)
            return table[amount] if table[amount] != unreachable else -1

        cases = __DATA__
        for coins, amount in cases:
            result = min_coins(coins, amount)
            print(f"硬币 {coins} 金额 {amount}: ", end="")
            print("无法凑出" if result < 0 else f"最少 {result} 枚")
        """,
        data=repr(variant["cases"]),
    )


def _lis(variant):
    return render(
        """
        from bisect import bisect_left

        def lis_length(values):
            tails = []
            for value in values:
                position = bisect_left(tails, value)
                if position == len(tails):
                    tails.append(value)
                else:
                    tails[position] = value
            return len(tails)

        def lis_sequence(values):
            tails = []
            tails_index = []
            parent = [-1] * len(values)
            for index, value in enumerate(values):
                position = bisect_left(tails, value)
                if position == len(tails):
                    tails.append(value)
                    tails_index.append(index)
                else:
                    tails[position] = value
                    tails_index[position] = index
                if position > 0:
                    parent[index] = tails_index[position - 1]
            current = tails_index[-1]
            result = []
            while current != -1:
                result.append(values[current])
                current = parent[current]
            return list(reversed(result))

        numbers = __DATA__
        print("序列:", numbers)
        print("最长递增子序列长度:", lis_length(numbers))
        print("一个最长递增子序列:", lis_sequence(numbers))
        """,
        data=repr(variant["numbers"]),
    )


def _sliding_window(variant):
    return render(
        """
        def max_window(values, size):
            if size <= 0 or size > len(values):
                return None
            current = sum(values[:size])
            best = current
            best_start = 0
            for start in range(1, len(values) - size + 1):
                current = current - values[start - 1] + values[start + size - 1]
                if current > best:
                    best = current
                    best_start = start
            return best, best_start, values[best_start:best_start + size]

        values = __DATA__
        size = __SIZE__
        best, start, window = max_window(values, size)
        print("数组:", values)
        print(f"窗口大小 {size} 的最大和: {best}")
        print("窗口起点:", start, "窗口内容:", window)
        """,
        data=repr(variant["values"]),
        size=repr(variant["size"]),
    )


def _two_pointers(variant):
    return render(
        """
        def pair_sum(values, target):
            left, right = 0, len(values) - 1
            while left < right:
                total = values[left] + values[right]
                if total == target:
                    return (values[left], values[right])
                if total < target:
                    left += 1
                else:
                    right -= 1
            return None

        values = sorted(__DATA__)
        target = __TARGET__
        result = pair_sum(values, target)
        print("排序后数组:", values)
        print("目标值:", target)
        print("找到的一对:", result if result else "不存在")

        count = 0
        left, right = 0, len(values) - 1
        while left < right:
            total = values[left] + values[right]
            if total < target:
                left += 1
            elif total > target:
                right -= 1
            else:
                count += 1
                left += 1
                right -= 1
        print("恰好相等的配对数量:", count)
        """,
        data=repr(variant["values"]),
        target=repr(variant["target"]),
    )


def _intervals(variant):
    return render(
        """
        def merge(intervals):
            ordered = sorted(intervals)
            result = []
            for start, end in ordered:
                if result and start <= result[-1][1]:
                    result[-1] = (result[-1][0], max(result[-1][1], end))
                else:
                    result.append((start, end))
            return result

        intervals = __DATA__
        merged = merge(intervals)
        covered = sum(end - start for start, end in merged)
        print("原始区间:", intervals)
        print("合并结果:", merged)
        print("合并后区间数:", len(merged), "总覆盖长度:", covered)
        """,
        data=repr(variant["intervals"]),
    )


def _rotate(variant):
    return render(
        """
        def rotate(matrix):
            return [list(row) for row in zip(*matrix[::-1])]

        def spiral(matrix):
            result = []
            while matrix:
                result.extend(matrix.pop(0))
                matrix = [list(row) for row in zip(*matrix)][::-1]
            return result

        matrix = __DATA__
        rotated = rotate(matrix)
        print("原矩阵:")
        for row in matrix:
            print(" ", row)
        print("顺时针旋转 90°:")
        for row in rotated:
            print(" ", row)
        print("螺旋顺序:", spiral([row[:] for row in matrix]))
        """,
        data=repr(variant["matrix"]),
    )


def _word_report(variant):
    return render(
        """
        import re
        from collections import Counter

        text = __TEXT__
        limit = __LIMIT__
        words = re.findall(r"[a-zA-Z']+", text.lower())
        counts = Counter(words)
        lengths = [len(word) for word in words]
        print("词数:", len(words), "不同词:", len(counts))
        print("平均词长:", round(sum(lengths) / len(lengths), 2))
        print("最长词:", max(words, key=len))
        print(f"出现至少 {limit} 次的词:")
        for word, count in counts.most_common():
            if count >= limit:
                print(f"  {word:<12} {count}")
        """,
        text=repr(variant["text"]),
        limit=repr(variant["limit"]),
    )


def _scheduler(variant):
    return render(
        """
        import heapq

        tasks = __DATA__
        heap = [
            (-priority, order, name, minutes)
            for order, (name, priority, minutes) in enumerate(tasks)
        ]
        heapq.heapify(heap)
        clock = 0
        done = []
        while heap:
            negative, order, name, minutes = heapq.heappop(heap)
            clock += minutes
            done.append((name, clock))
            print(f"完成 {name:<10} 用时 {minutes:>3} 分钟 当前时刻 {clock}")
        print("总耗时:", clock, "分钟")
        print("完成顺序:", [name for name, _ in done])
        """,
        data=repr(variant["tasks"]),
    )


def _union_find(variant):
    return render(
        """
        class UnionFind:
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

        nodes = __NODES__
        edges = __EDGES__
        uf = UnionFind(nodes)
        merged = 0
        for left, right in edges:
            if uf.union(left, right):
                merged += 1
        groups = {}
        for node in nodes:
            groups.setdefault(uf.find(node), []).append(node)
        print("节点:", nodes)
        print("边:", edges)
        print("合并次数:", merged, "连通分量数:", len(groups))
        for root, members in groups.items():
            print(f"  根 {root}: {members}")
        """,
        nodes=repr(variant["nodes"]),
        edges=repr(variant["edges"]),
    )


def _trie(variant):
    return render(
        """
        class Trie:
            def __init__(self):
                self.root = {}

            def insert(self, word):
                node = self.root
                for character in word:
                    node = node.setdefault(character, {})
                node["$"] = True

            def search(self, word):
                node = self.root
                for character in word:
                    if character not in node:
                        return False
                    node = node[character]
                return "$" in node

            def starts_with(self, prefix):
                node = self.root
                for character in prefix:
                    if character not in node:
                        return []
                    node = node[character]
                words = []
                def walk(current, path):
                    if "$" in current:
                        words.append(path)
                    for character, child in current.items():
                        if character != "$":
                            walk(child, path + character)
                walk(node, prefix)
                return sorted(words)

        words = __WORDS__
        trie = Trie()
        for word in words:
            trie.insert(word)
        print("词典:", sorted(words))
        for query in __QUERIES__:
            print(f"search({query!r}) =", trie.search(query))
        print("前缀 __PREFIX__ 的联想:", trie.starts_with(__PREFIX__))
        """,
        words=repr(variant["words"]),
        queries=repr(variant["queries"]),
        prefix=repr(variant["prefix"]),
    )


def _backtracking(variant):
    return render(
        """
        def subsets(values):
            result = []
            def walk(index, path):
                result.append(path[:])
                for position in range(index, len(values)):
                    path.append(values[position])
                    walk(position + 1, path)
                    path.pop()
            walk(0, [])
            return result

        def permutations(values):
            result = []
            def walk(path, remaining):
                if not remaining:
                    result.append(path[:])
                    return
                for index, value in enumerate(remaining):
                    walk(path + [value], remaining[:index] + remaining[index + 1:])
            walk([], list(values))
            return result

        values = __DATA__
        all_subsets = subsets(values)
        all_orders = permutations(values)
        print("集合:", values)
        print("子集数量:", len(all_subsets), "子集:", all_subsets)
        print("排列数量:", len(all_orders))
        for order in all_orders[:__SHOW__]:
            print(" ", order)
        """,
        data=repr(variant["values"]),
        show=repr(variant["show"]),
    )


MEDIUM_FAMILIES = [
    {
        "slug": "lru-cache",
        "title": "LRU 缓存：{topic}",
        "desc": "实现{topic}的最少使用淘汰缓存，演示 OrderedDict 的移动与弹出策略。",
        "tags": ["design", "cache"],
        "build": _lru,
        "variants": [
            {"slug": "browser", "topic": "浏览器缓存", "capacity": 2, "operations": [("put", "a", 1), ("put", "b", 2), ("get", "a", None), ("put", "c", 3), ("get", "b", None), ("get", "c", None)]},
            {"slug": "session", "topic": "会话缓存", "capacity": 3, "operations": [("put", "user", 10), ("put", "token", 20), ("put", "theme", 30), ("get", "user", None), ("put", "lang", 40), ("get", "token", None)]},
            {"slug": "config", "topic": "配置缓存", "capacity": 1, "operations": [("put", "dev", 1), ("put", "prod", 2), ("get", "dev", None), ("get", "prod", None)]},
            {"slug": "images", "topic": "图片缓存", "capacity": 4, "operations": [("put", "logo", 1), ("put", "hero", 2), ("put", "icon", 3), ("get", "logo", None), ("put", "avatar", 4), ("put", "chart", 5), ("get", "hero", None)]},
            {"slug": "query", "topic": "查询缓存", "capacity": 2, "operations": [("put", "q1", 1), ("put", "q2", 2), ("put", "q1", 3), ("put", "q3", 4), ("get", "q2", None), ("get", "q1", None)]},
        ],
    },
    {
        "slug": "bfs-grid",
        "title": "网格寻路：{topic}",
        "desc": "用 BFS 在{topic}的字符网格中寻找最短路径，并重建完整路线。",
        "tags": ["graphs", "bfs"],
        "build": _bfs,
        "variants": [
            {"slug": "campus", "topic": "校园地图", "grid": ["S..#", ".#..", "..#.", "...G"], "start": (0, 0), "goal": (3, 3)},
            {"slug": "warehouse", "topic": "仓库拣货", "grid": ["S....", ".##..", "..#..", "..#..", "...G."], "start": (0, 0), "goal": (4, 3)},
            {"slug": "museum", "topic": "博物馆导览", "grid": ["S.....", ".####.", ".#....", ".#.##.", ".#..G.", "......"], "start": (0, 0), "goal": (4, 4)},
            {"slug": "garage", "topic": "地下车库", "grid": ["#S....#", "#.###.#", "#...#.#", "###.#.#", "#...#.#", "#.###.#", "#....G#"], "start": (0, 1), "goal": (6, 5)},
            {"slug": "park", "topic": "公园步道", "grid": ["S.#...", ".#..##", "...G..", "##..#.", "...#.."], "start": (0, 0), "goal": (2, 3)},
        ],
    },
    {
        "slug": "dijkstra",
        "title": "加权最短路：{topic}",
        "desc": "用 Dijkstra 算法计算{topic}中从源点到各节点的最短距离。",
        "tags": ["graphs", "shortest-path"],
        "build": _dijkstra,
        "variants": [
            {"slug": "small", "topic": "小型网络", "source": "A", "graph": {"A": {"B": 4, "C": 2}, "B": {"C": 1, "D": 5}, "C": {"D": 8, "E": 10}, "D": {"E": 2}, "E": {}}},
            {"slug": "router", "topic": "路由拓扑", "source": "S", "graph": {"S": {"A": 7, "B": 2, "C": 3}, "A": {"B": 3, "D": 4}, "B": {"D": 4, "E": 6}, "C": {"E": 8}, "D": {"E": 1}, "E": {}}},
            {"slug": "delivery", "topic": "配送路线", "source": "仓库", "graph": {"仓库": {"站点A": 6, "站点B": 2}, "站点A": {"站点C": 5}, "站点B": {"站点A": 1, "站点C": 7}, "站点C": {"终点": 3}, "终点": {}}},
            {"slug": "metro", "topic": "地铁换乘", "source": "东站", "graph": {"东站": {"广场": 4, "公园": 9}, "广场": {"公园": 2, "大学": 7}, "公园": {"大学": 3, "机场": 12}, "大学": {"机场": 5}, "机场": {}}},
            {"slug": "game", "topic": "游戏地图", "source": "起点", "graph": {"起点": {"森林": 3, "村庄": 8}, "森林": {"洞穴": 4, "村庄": 2}, "村庄": {"城堡": 6}, "洞穴": {"城堡": 5}, "城堡": {}}},
        ],
    },
    {
        "slug": "topo-sort",
        "title": "依赖排序：{topic}",
        "desc": "用 Kahn 算法对{topic}的依赖图做拓扑排序，并检测是否存在环。",
        "tags": ["graphs", "topology"],
        "build": _topo,
        "variants": [
            {"slug": "letters", "topic": "字母依赖", "graph": {"A": ["C"], "B": ["C", "D"], "C": ["E"], "D": ["F"], "E": ["F"], "F": []}},
            {"slug": "release", "topic": "发布流程", "graph": {"设计": ["实现"], "实现": ["测试", "部署"], "测试": ["部署"], "部署": []}},
            {"slug": "simple", "topic": "三步流程", "graph": {"a": ["b"], "b": ["c"], "c": []}},
            {"slug": "morning", "topic": "晨间流程", "graph": {"起床": ["早餐"], "早餐": ["通勤"], "通勤": ["工作"], "工作": ["休息"], "休息": []}},
            {"slug": "backend", "topic": "后端架构", "graph": {"db": ["api"], "cache": ["api"], "api": ["web", "worker"], "web": [], "worker": []}},
        ],
    },
    {
        "slug": "bst",
        "title": "二叉搜索树：{topic}",
        "desc": "实现{topic}的插入、查找与中序遍历，观察 BST 的有序性质。",
        "tags": ["trees", "search"],
        "build": _bst,
        "variants": [
            {"slug": "balanced", "topic": "随机整数树", "values": [50, 30, 70, 20, 40, 60, 80], "target": 60},
            {"slug": "small", "topic": "小型树", "values": [8, 3, 10, 1, 6, 14, 4, 7, 13], "target": 13},
            {"slug": "layered", "topic": "三叉层次", "values": [100, 50, 150, 25, 75, 125, 175], "target": 125},
            {"slug": "missing", "topic": "查漏补缺", "values": [5, 2, 8, 1, 3, 7, 9], "target": 4},
            {"slug": "wide", "topic": "较大范围", "values": [41, 20, 65, 11, 29, 50, 91], "target": 50},
        ],
    },
    {
        "slug": "heap-topk",
        "title": "堆与 Top-K：{topic}",
        "desc": "用 heapq 从{topic}的数据中取出最大和最小的若干项，并演示堆弹出顺序。",
        "tags": ["heap", "sorting"],
        "build": _heap,
        "variants": [
            {"slug": "scores", "topic": "成绩榜", "scores": [88, 92, 79, 95, 85, 90], "k": 3},
            {"slug": "small", "topic": "小数据集", "scores": [12, 5, 18, 7, 25, 3, 20], "k": 2},
            {"slug": "dense", "topic": "高分密集", "scores": [100, 98, 97, 96, 95], "k": 2},
            {"slug": "wide", "topic": "分布广泛", "scores": [45, 67, 23, 89, 12, 78, 56, 34], "k": 4},
            {"slug": "ties", "topic": "重复分数", "scores": [5, 5, 4, 4, 3, 3, 2, 1], "k": 3},
        ],
    },
    {
        "slug": "lcs",
        "title": "最长公共子序列：{topic}",
        "desc": "用动态规划求{topic}中字符串对的最长公共子序列及长度。",
        "tags": ["dynamic-programming", "strings"],
        "build": _lcs,
        "variants": [
            {"slug": "classic", "topic": "经典序列", "pairs": [("ABCBDAB", "BDCABA"), ("AGGTAB", "GXTXAYB")]},
            {"slug": "genes", "topic": "基因片段", "pairs": [("GATTACA", "GCATGCU"), ("ACGTACGT", "TACGATCG")]},
            {"slug": "jobs", "topic": "职位名称", "pairs": [("前端开发", "前端工程师"), ("数据分析", "数据科学家")]},
            {"slug": "words", "topic": "英文单词", "pairs": [("dynamic", "programming"), ("library", "binary")]},
            {"slug": "typos", "topic": "近似拼写", "pairs": [("kitten", "sitting"), ("flaw", "lawn")]},
        ],
    },
    {
        "slug": "edit-distance",
        "title": "编辑距离：{topic}",
        "desc": "计算{topic}中词语之间的 Levenshtein 距离，并换算相似度。",
        "tags": ["dynamic-programming", "text"],
        "build": _edit_distance,
        "variants": [
            {"slug": "spelling", "topic": "拼写纠正", "pairs": [("kitten", "sitting"), ("flaw", "lawn")]},
            {"slug": "replace", "topic": "单词替换", "pairs": [("intention", "execution"), ("books", "back")]},
            {"slug": "long", "topic": "长词对照", "pairs": [("character", "characters"), ("distance", "instance")]},
            {"slug": "swap", "topic": "字符交换", "pairs": [("python", "pyhton"), ("naive", "niave")]},
            {"slug": "chinese", "topic": "中文词语", "pairs": [("算法", "算术"), ("编程", "编成")]},
        ],
    },
    {
        "slug": "knapsack",
        "title": "0/1 背包：{topic}",
        "desc": "用一维动态规划解决{topic}的背包问题，比较物品的单位重量价值。",
        "tags": ["dynamic-programming", "optimization"],
        "build": _knapsack,
        "variants": [
            {"slug": "camping", "topic": "露营装备", "items": [(2, 3, "笔记本"), (3, 4, "水壶"), (4, 5, "帐篷"), (5, 8, "睡袋")], "capacity": 7},
            {"slug": "tools", "topic": "维修工具", "items": [(1, 2, "螺丝"), (3, 4, "扳手"), (4, 5, "电钻"), (5, 9, "工具箱")], "capacity": 8},
            {"slug": "combo", "topic": "组合选择", "items": [(2, 4, "A"), (2, 5, "B"), (3, 6, "C"), (4, 9, "D")], "capacity": 6},
            {"slug": "increasing", "topic": "递增价值", "items": [(1, 1, "a"), (2, 3, "b"), (3, 5, "c"), (4, 7, "d"), (5, 9, "e")], "capacity": 10},
            {"slug": "photo", "topic": "摄影器材", "items": [(6, 10, "相机"), (2, 5, "镜头"), (3, 4, "电池"), (4, 7, "三脚架")], "capacity": 9},
        ],
    },
    {
        "slug": "coin-change",
        "title": "硬币找零：{topic}",
        "desc": "用动态规划求{topic}中不同硬币组合的最少枚数，并处理无法凑出的情况。",
        "tags": ["dynamic-programming", "coins"],
        "build": _coin_change,
        "variants": [
            {"slug": "common", "topic": "常见面额", "cases": [([1, 2, 5], 11), ([2, 5, 10], 27)]},
            {"slug": "round", "topic": "凑整金额", "cases": [([1, 3, 4], 6), ([2, 4, 6], 14)]},
            {"slug": "impossible", "topic": "无法凑出", "cases": [([3, 4], 11), ([5, 7], 13)]},
            {"slug": "dollar", "topic": "美元硬币", "cases": [([1, 5, 10, 25], 63), ([1, 5, 10, 25], 99)]},
            {"slug": "coprime", "topic": "互质硬币", "cases": [([7, 11], 13), ([4, 9], 23)]},
        ],
    },
    {
        "slug": "lis",
        "title": "最长递增子序列：{topic}",
        "desc": "借助二分维护 tails，求{topic}序列的 LIS 长度并重建一个解。",
        "tags": ["dynamic-programming", "binary-search"],
        "build": _lis,
        "variants": [
            {"slug": "mixed", "topic": "混合序列", "numbers": [10, 9, 2, 5, 3, 7, 101, 18]},
            {"slug": "duplicates", "topic": "重复元素", "numbers": [0, 1, 0, 3, 2, 3]},
            {"slug": "same", "topic": "全相同", "numbers": [7, 7, 7, 7]},
            {"slug": "classic", "topic": "经典案例", "numbers": [3, 1, 4, 1, 5, 9, 2, 6]},
            {"slug": "decreasing", "topic": "递减序列", "numbers": [50, 40, 30, 20, 10]},
        ],
    },
    {
        "slug": "sliding-window",
        "title": "滑动窗口：{topic}",
        "desc": "用固定大小滑动窗口求{topic}数组中的最大连续和及对应区间。",
        "tags": ["arrays", "sliding-window"],
        "build": _sliding_window,
        "variants": [
            {"slug": "small", "topic": "小额窗口", "values": [2, 1, 5, 1, 3, 2], "size": 3},
            {"slug": "long", "topic": "长数组", "values": [1, 4, 2, 10, 23, 3, 1, 0, 20], "size": 4},
            {"slug": "constant", "topic": "恒定值", "values": [5, 5, 5, 5, 5], "size": 2},
            {"slug": "negative", "topic": "含负数", "values": [10, -2, 3, -4, 5, 6, -1], "size": 3},
            {"slug": "increasing", "topic": "递增序列", "values": [1, 2, 3, 4, 5, 6, 7, 8], "size": 5},
        ],
    },
    {
        "slug": "two-pointers",
        "title": "双指针求和：{topic}",
        "desc": "在排序数组中用双指针寻找{topic}的目标和配对，并统计配对数量。",
        "tags": ["arrays", "two-pointers"],
        "build": _two_pointers,
        "variants": [
            {"slug": "basic", "topic": "基础配对", "values": [1, 2, 3, 4, 6], "target": 6},
            {"slug": "middle", "topic": "中段查找", "values": [2, 5, 8, 12, 15, 18], "target": 20},
            {"slug": "odd", "topic": "奇数数组", "values": [1, 3, 5, 7, 9], "target": 12},
            {"slug": "duplicates", "topic": "重复值", "values": [4, 4, 4, 4], "target": 8},
            {"slug": "negative", "topic": "含负数", "values": [-5, -2, 0, 3, 8], "target": 3},
        ],
    },
    {
        "slug": "merge-intervals",
        "title": "区间合并：{topic}",
        "desc": "对{topic}的区间集合排序并合并重叠部分，统计覆盖长度。",
        "tags": ["arrays", "intervals"],
        "build": _intervals,
        "variants": [
            {"slug": "schedule", "topic": "日常日程", "intervals": [(1, 3), (2, 6), (8, 10), (15, 18)]},
            {"slug": "gaps", "topic": "两段空闲", "intervals": [(5, 8), (1, 4), (9, 12)]},
            {"slug": "nested", "topic": "包含关系", "intervals": [(1, 10), (2, 3), (4, 5)]},
            {"slug": "touching", "topic": "首尾相接", "intervals": [(0, 2), (2, 4), (4, 6)]},
            {"slug": "split", "topic": "跨段合并", "intervals": [(30, 40), (10, 20), (25, 35)]},
        ],
    },
    {
        "slug": "matrix-rotate",
        "title": "矩阵旋转：{topic}",
        "desc": "对{topic}的矩阵做顺时针旋转与螺旋遍历，练习 zip 与切片。",
        "tags": ["matrices", "arrays"],
        "build": _rotate,
        "variants": [
            {"slug": "two", "topic": "2×2 矩阵", "matrix": [[1, 2], [3, 4]]},
            {"slug": "two-three", "topic": "2×3 矩阵", "matrix": [[1, 2, 3], [4, 5, 6]]},
            {"slug": "three", "topic": "3×3 数字阵", "matrix": [[1, 2, 3], [4, 5, 6], [7, 8, 9]]},
            {"slug": "wide", "topic": "宽矩阵", "matrix": [[5, 7, 9, 11], [2, 4, 6, 8]]},
            {"slug": "tall", "topic": "高矩阵", "matrix": [[1, 0], [0, 1], [2, 3]]},
        ],
    },
    {
        "slug": "word-report",
        "title": "词频报告：{topic}",
        "desc": "用正则与 Counter 生成{topic}的词频报告，统计词长和高频词。",
        "tags": ["regex", "collections"],
        "build": _word_report,
        "variants": [
            {"slug": "slogan", "topic": "编程口号", "text": "python is fast python is clear and python runs everywhere", "limit": 2},
            {"slug": "science", "topic": "数据科学", "text": "data data science needs clean data and good tools", "limit": 2},
            {"slug": "pangram", "topic": "经典句子", "text": "the quick brown fox jumps over the lazy dog", "limit": 1},
            {"slug": "loop", "topic": "开发循环", "text": "code test code review code deploy repeat", "limit": 1},
            {"slug": "growth", "topic": "成长记录", "text": "A small library grows one example at a time", "limit": 2},
        ],
    },
    {
        "slug": "task-scheduler",
        "title": "优先任务调度：{topic}",
        "desc": "用堆按优先级调度{topic}中的任务，输出完成顺序与总耗时。",
        "tags": ["heap", "simulation"],
        "build": _scheduler,
        "variants": [
            {"slug": "work", "topic": "工作清单", "tasks": [("写报告", 3, 45), ("回邮件", 2, 15), ("修 bug", 5, 30), ("开会", 4, 60)]},
            {"slug": "project", "topic": "项目阶段", "tasks": [("设计", 4, 120), ("评审", 5, 60), ("编码", 3, 180)]},
            {"slug": "day", "topic": "一天流程", "tasks": [("早餐", 1, 10), ("通勤", 2, 30), ("工作", 3, 240)]},
            {"slug": "ops", "topic": "运维任务", "tasks": [("备份", 5, 20), ("清理", 2, 15), ("监控", 4, 10), ("巡检", 3, 25)]},
            {"slug": "study", "topic": "学习计划", "tasks": [("练习", 3, 30), ("阅读", 2, 20), ("复盘", 4, 15)]},
        ],
    },
    {
        "slug": "union-find",
        "title": "并查集：{topic}",
        "desc": "用并查集维护{topic}的连通关系，统计连通分量与合并次数。",
        "tags": ["graphs", "union-find"],
        "build": _union_find,
        "variants": [
            {"slug": "letters", "topic": "小组连通", "nodes": ["A", "B", "C", "D", "E"], "edges": [("A", "B"), ("C", "D"), ("B", "C")]},
            {"slug": "numbers", "topic": "数字集合", "nodes": [1, 2, 3, 4, 5, 6], "edges": [(1, 2), (4, 5)]},
            {"slug": "cities", "topic": "城市网络", "nodes": ["北京", "上海", "广州", "深圳", "成都"], "edges": [("北京", "上海"), ("广州", "深圳"), ("上海", "广州")]},
            {"slug": "cycle", "topic": "闭环检测", "nodes": ["x", "y", "z"], "edges": [("x", "y"), ("y", "z"), ("x", "z")]},
            {"slug": "chain", "topic": "链式合并", "nodes": list(range(1, 8)), "edges": [(1, 2), (2, 3), (5, 6), (6, 7)]},
        ],
    },
    {
        "slug": "trie",
        "title": "前缀树：{topic}",
        "desc": "实现{topic}的 Trie 词典，支持精确查找与前缀联想。",
        "tags": ["trees", "strings"],
        "build": _trie,
        "variants": [
            {"slug": "languages", "topic": "编程语言词典", "words": ["python", "pyodide", "pytorch", "java", "javascript", "go"], "queries": ["python", "py", "java"], "prefix": "py"},
            {"slug": "words", "topic": "单词联想", "words": ["apple", "application", "apply", "banana", "band"], "queries": ["app", "apply", "band"], "prefix": "app"},
            {"slug": "short", "topic": "短词前缀", "words": ["do", "dog", "door", "dot"], "queries": ["do", "dose", "door"], "prefix": "do"},
            {"slug": "chinese", "topic": "中文词库", "words": ["数据", "数据库", "数据流", "算法", "动画"], "queries": ["数据", "算法", "模型"], "prefix": "数据"},
            {"slug": "mixed", "topic": "混合词典", "words": ["api", "app", "apple", "application", "banana"], "queries": ["api", "apples", "banana"], "prefix": "ap"},
        ],
    },
    {
        "slug": "backtracking",
        "title": "回溯组合：{topic}",
        "desc": "用回溯生成{topic}的全部子集与排列，观察搜索树的展开过程。",
        "tags": ["backtracking", "algorithms"],
        "build": _backtracking,
        "variants": [
            {"slug": "three", "topic": "三元素集合", "values": [1, 2, 3], "show": 6},
            {"slug": "letters", "topic": "字母组合", "values": ["A", "B"], "show": 4},
            {"slug": "four", "topic": "四元素集合", "values": [1, 2, 3, 4], "show": 8},
            {"slug": "colors", "topic": "颜色组合", "values": ["红", "蓝", "绿"], "show": 6},
            {"slug": "pair", "topic": "双元素集合", "values": [5, 10], "show": 4},
        ],
    },
]


MEDIUM_EXAMPLES_ROUND12 = build_examples(
    difficulty="intermediate",
    prefix="lib-medium",
    start=66,
    families=MEDIUM_FAMILIES,
)
"""Fifty advanced Python examples for the public library.

These examples are larger than the beginner and intermediate sets: parsers,
virtual machines, compression, graph algorithms, simulations and small
application architectures.  They stay inside the standard library and keep each
run short enough for the browser kernel.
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


COMPLEX_EXAMPLES = (
    _ex(
        "lib-complex-001-recursive-descent-calculator",
        "递归下降计算器：词法与语法分析",
        "手工实现分词器和递归下降解析器，支持加减乘除、括号和一元负号。",
        ["parsers", "algorithms", "classes"],
        """
        import re

        TOKEN_RE = re.compile(r"\\s*(?:(\\d+(?:\\.\\d+)?)|([-+*/()]))")

        def tokenize(text):
            tokens = []
            position = 0
            while position < len(text):
                match = TOKEN_RE.match(text, position)
                if match is None:
                    raise ValueError(f"无法识别的字符: {text[position]!r}")
                position = match.end()
                if match.group(1) is not None:
                    tokens.append(("number", float(match.group(1))))
                else:
                    tokens.append(("operator", match.group(2)))
            tokens.append(("end", None))
            return tokens

        class Parser:
            def __init__(self, tokens):
                self.tokens = tokens
                self.position = 0

            def peek(self):
                return self.tokens[self.position]

            def take(self):
                token = self.tokens[self.position]
                self.position += 1
                return token

            def parse(self):
                value = self.expression()
                if self.peek()[0] != "end":
                    raise ValueError("表达式末尾有多余内容")
                return value

            def expression(self):
                value = self.term()
                while self.peek() in {("operator", "+"), ("operator", "-")}:
                    operator = self.take()[1]
                    right = self.term()
                    value = value + right if operator == "+" else value - right
                return value

            def term(self):
                value = self.factor()
                while self.peek() in {("operator", "*"), ("operator", "/")}:
                    operator = self.take()[1]
                    right = self.factor()
                    if operator == "*":
                        value *= right
                    else:
                        if right == 0:
                            raise ZeroDivisionError("除数不能为零")
                        value /= right
                return value

            def factor(self):
                kind, value = self.take()
                if kind == "number":
                    return value
                if kind == "operator" and value == "(":
                    result = self.expression()
                    if self.take() != ("operator", ")"):
                        raise ValueError("缺少右括号")
                    return result
                if kind == "operator" and value == "-":
                    return -self.factor()
                raise ValueError(f"意外的记号: {value!r}")

        expressions = [
            "3 + 4 * 2",
            "(3 + 4) * 2",
            "-2 * (5 - 8) / 3",
            "10 / (2 + 3)",
        ]
        for expression in expressions:
            value = Parser(tokenize(expression)).parse()
            print(f"{expression} = {value}")
        """,
    ),
    _ex(
        "lib-complex-002-stack-vm",
        "栈式虚拟机：解释阶乘程序",
        "实现一个带变量、跳转和算术指令的小型栈式虚拟机，并运行计算阶乘的字节码。",
        ["interpreters", "classes", "algorithms"],
        """
        class StackVM:
            def __init__(self, program, labels):
                self.program = program
                self.labels = labels
                self.stack = []
                self.variables = {}
                self.position = 0

            def push(self, value):
                self.stack.append(value)

            def pop(self):
                if not self.stack:
                    raise RuntimeError("栈为空")
                return self.stack.pop()

            def run(self):
                while self.position < len(self.program):
                    instruction = self.program[self.position]
                    operation = instruction[0]
                    argument = instruction[1] if len(instruction) > 1 else None
                    self.position += 1
                    if operation == "PUSH":
                        self.push(argument)
                    elif operation == "POP":
                        self.pop()
                    elif operation == "ADD":
                        self.push(self.pop() + self.pop())
                    elif operation == "SUB":
                        right, left = self.pop(), self.pop()
                        self.push(left - right)
                    elif operation == "MUL":
                        self.push(self.pop() * self.pop())
                    elif operation == "DUP":
                        value = self.pop()
                        self.push(value)
                        self.push(value)
                    elif operation == "STORE":
                        self.variables[argument] = self.pop()
                    elif operation == "LOAD":
                        self.push(self.variables[argument])
                    elif operation == "PRINT":
                        print("输出:", self.pop())
                    elif operation == "JZ":
                        if self.pop() == 0:
                            self.position = self.labels[argument]
                    elif operation == "JMP":
                        self.position = self.labels[argument]
                    elif operation == "HALT":
                        break
                    else:
                        raise ValueError(f"未知指令: {operation}")
                return self.stack, self.variables

        program = [
            ("PUSH", 1),
            ("STORE", "acc"),
            ("PUSH", 5),
            ("STORE", "n"),
            ("LOAD", "n"),
            ("JZ", "end"),
            ("LOAD", "acc"),
            ("LOAD", "n"),
            ("MUL",),
            ("STORE", "acc"),
            ("LOAD", "n"),
            ("PUSH", 1),
            ("SUB",),
            ("STORE", "n"),
            ("JMP", "loop"),
            ("LOAD", "acc"),
            ("PRINT",),
            ("HALT",),
        ]
        machine = StackVM(program, {"loop": 4, "end": 15})
        stack, variables = machine.run()
        print("最终变量:", variables)
        print("剩余栈:", stack)
        """,
    ),
    _ex(
        "lib-complex-003-json-parser",
        "手写 JSON 解析器",
        "不调用 json.loads，逐字符解析对象、数组、字符串、数字、布尔值和 null。",
        ["parsers", "json", "classes"],
        """
        import json

        class JsonParser:
            def __init__(self, text):
                self.text = text
                self.position = 0

            def parse(self):
                value = self.value()
                self.skip_space()
                if self.position != len(self.text):
                    raise ValueError(f"多余内容: {self.text[self.position:]!r}")
                return value

            def skip_space(self):
                while (
                    self.position < len(self.text)
                    and self.text[self.position].isspace()
                ):
                    self.position += 1

            def value(self):
                self.skip_space()
                if self.position >= len(self.text):
                    raise ValueError("输入意外结束")
                character = self.text[self.position]
                if character == "{":
                    return self.object()
                if character == "[":
                    return self.array()
                if character == '"':
                    return self.string()
                for literal, result in [
                    ("true", True),
                    ("false", False),
                    ("null", None),
                ]:
                    if self.text.startswith(literal, self.position):
                        self.position += len(literal)
                        return result
                return self.number()

            def object(self):
                self.position += 1
                result = {}
                self.skip_space()
                if self.position < len(self.text) and self.text[self.position] == "}":
                    self.position += 1
                    return result
                while True:
                    self.skip_space()
                    key = self.string()
                    self.skip_space()
                    if self.text[self.position] != ":":
                        raise ValueError("对象缺少冒号")
                    self.position += 1
                    result[key] = self.value()
                    self.skip_space()
                    if self.text[self.position] == "}":
                        self.position += 1
                        return result
                    if self.text[self.position] != ",":
                        raise ValueError("对象成员之间缺少逗号")
                    self.position += 1

            def array(self):
                self.position += 1
                result = []
                self.skip_space()
                if self.position < len(self.text) and self.text[self.position] == "]":
                    self.position += 1
                    return result
                while True:
                    result.append(self.value())
                    self.skip_space()
                    if self.text[self.position] == "]":
                        self.position += 1
                        return result
                    if self.text[self.position] != ",":
                        raise ValueError("数组元素之间缺少逗号")
                    self.position += 1

            def string(self):
                if self.text[self.position] != '"':
                    raise ValueError("字符串必须以双引号开始")
                self.position += 1
                characters = []
                backslash = chr(92)
                escapes = {
                    '"': '"',
                    backslash: backslash,
                    "/": "/",
                    "n": chr(10),
                    "t": chr(9),
                    "r": chr(13),
                }
                while self.position < len(self.text):
                    character = self.text[self.position]
                    if character == '"':
                        self.position += 1
                        return "".join(characters)
                    if character == backslash:
                        self.position += 1
                        escape = self.text[self.position]
                        if escape == "u":
                            code = self.text[self.position + 1:self.position + 5]
                            characters.append(chr(int(code, 16)))
                            self.position += 5
                        else:
                            characters.append(escapes.get(escape, escape))
                            self.position += 1
                    else:
                        characters.append(character)
                        self.position += 1
                raise ValueError("字符串没有结束")

            def number(self):
                start = self.position
                while (
                    self.position < len(self.text)
                    and self.text[self.position] in "-+.eE0123456789"
                ):
                    self.position += 1
                raw = self.text[start:self.position]
                if not raw:
                    raise ValueError("无法解析的值")
                if any(marker in raw for marker in ".eE"):
                    return float(raw)
                return int(raw)

        source = '''
        {
          "name": "Zzurvanaes",
          "active": true,
          "versions": [1, 2.5, 3],
          "meta": {"tags": ["python", "browser"], "owner": null}
        }
        '''
        parsed = JsonParser(source).parse()
        print(json.dumps(parsed, ensure_ascii=False, indent=2))
        print("版本数量:", len(parsed["versions"]))
        print("第二个标签:", parsed["meta"]["tags"][1])
        """,
    ),
    _ex(
        "lib-complex-004-markdown-renderer",
        "迷你 Markdown 渲染器",
        "把标题、段落、列表、行内代码、粗体和链接转换为 HTML，并转义原始标签。",
        ["parsers", "text", "html"],
        """
        import html
        import re

        def inline(text):
            text = html.escape(text)
            text = re.sub(r"`([^`]+)`", r"<code>\\1</code>", text)
            text = re.sub(r"\\*\\*([^*]+)\\*\\*", r"<strong>\\1</strong>", text)
            text = re.sub(
                r"\\[([^\\]]+)\\]\\(([^)]+)\\)",
                r'<a href="\\2">\\1</a>',
                text,
            )
            return text

        def render(markdown):
            output = []
            paragraph = []
            list_open = False
            code_open = False
            code_lines = []

            def flush_paragraph():
                if paragraph:
                    output.append("<p>" + inline(" ".join(paragraph)) + "</p>")
                    paragraph.clear()

            def close_list():
                nonlocal list_open
                if list_open:
                    output.append("</ul>")
                    list_open = False

            for line in markdown.splitlines():
                if line.startswith("```"):
                    if code_open:
                        output.append(
                            "<pre><code>"
                            + html.escape(chr(10).join(code_lines))
                            + "</code></pre>"
                        )
                        code_lines.clear()
                        code_open = False
                    else:
                        flush_paragraph()
                        close_list()
                        code_open = True
                    continue
                if code_open:
                    code_lines.append(line)
                    continue
                if line.startswith("# "):
                    flush_paragraph()
                    close_list()
                    output.append("<h1>" + inline(line[2:]) + "</h1>")
                elif line.startswith("- "):
                    flush_paragraph()
                    if not list_open:
                        output.append("<ul>")
                        list_open = True
                    output.append("<li>" + inline(line[2:]) + "</li>")
                elif not line.strip():
                    flush_paragraph()
                    close_list()
                else:
                    close_list()
                    paragraph.append(line.strip())
            flush_paragraph()
            close_list()
            return chr(10).join(output)

        source = '''
        # 浏览器中的 Python

        这是一个 **迷你渲染器**，支持 `inline code` 与 [链接](https://zzurvanaes.info)。

        - 第一项
        - 第二项

        ```
        print("hello")
        ```
        '''
        print(render(source))
        """,
    ),
    _ex(
        "lib-complex-005-csv-query-engine",
        "CSV 查询引擎：筛选、排序与投影",
        "把 CSV 读入字典列表，再组合谓词、排序键、列投影和行数限制生成报表。",
        ["csv", "data", "functions"],
        """
        import csv
        from io import StringIO

        raw = '''name,region,sales,active
        键盘,华东,299,true
        鼠标,华东,129,true
        显示器,华南,899,true
        耳机,华北,199,false
        摄像头,华北,349,true
        '''

        def query(rows, predicate=None, sort_key=None, reverse=False,
                  columns=None, limit=None):
            selected = [
                row for row in rows
                if predicate is None or predicate(row)
            ]
            if sort_key is not None:
                selected.sort(key=sort_key, reverse=reverse)
            if columns is not None:
                selected = [
                    {column: row[column] for column in columns}
                    for row in selected
                ]
            if limit is not None:
                selected = selected[:limit]
            return selected

        with StringIO(raw.strip()) as buffer:
            rows = list(csv.DictReader(buffer))
        for row in rows:
            row["sales"] = int(row["sales"])
            row["active"] = row["active"] == "true"

        active = query(
            rows,
            predicate=lambda row: row["active"] and row["sales"] >= 200,
            sort_key=lambda row: -row["sales"],
            columns=["name", "region", "sales"],
            limit=3,
        )
        print("筛选结果:")
        for row in active:
            print(f"- {row['name']} / {row['region']} / {row['sales']}")

        totals = {}
        for row in rows:
            totals[row["region"]] = totals.get(row["region"], 0) + row["sales"]
        print("地区合计:", dict(sorted(totals.items())))
        """,
    ),
    _ex(
        "lib-complex-006-event-bus",
        "事件总线：通配符订阅与优先级",
        "实现支持通配符主题、订阅优先级和取消订阅的进程内事件总线。",
        ["events", "classes", "fnmatch"],
        """
        from collections import defaultdict
        from fnmatch import fnmatchcase

        class EventBus:
            def __init__(self):
                self.subscribers = defaultdict(list)
                self.counter = 0

            def subscribe(self, pattern, handler, priority=0):
                entry = (-priority, self.counter, handler)
                self.counter += 1
                self.subscribers[pattern].append(entry)
                self.subscribers[pattern].sort()
                return pattern, entry[2]

            def unsubscribe(self, pattern, handler):
                entries = self.subscribers[pattern]
                self.subscribers[pattern] = [
                    entry for entry in entries if entry[2] is not handler
                ]

            def publish(self, topic, payload):
                deliveries = []
                for pattern, entries in self.subscribers.items():
                    if not fnmatchcase(topic, pattern):
                        continue
                    for _, _, handler in entries:
                        deliveries.append((pattern, handler(topic, payload)))
                return deliveries

        bus = EventBus()
        audit_log = []

        def archive(topic, payload):
            audit_log.append((topic, payload["id"]))
            return "archive"

        def notify(topic, payload):
            return f"notify:{payload['id']}"

        bus.subscribe("order.*", archive, priority=1)
        bus.subscribe("order.created", notify, priority=5)
        bus.subscribe("user.*", lambda topic, payload: "user-event")

        print("发布 order.created:")
        for pattern, result in bus.publish("order.created", {"id": 42}):
            print(f"- {pattern}: {result}")
        print("发布 order.cancelled:")
        for pattern, result in bus.publish("order.cancelled", {"id": 43}):
            print(f"- {pattern}: {result}")
        bus.unsubscribe("order.*", archive)
        print("取消订阅后:")
        for pattern, result in bus.publish("order.created", {"id": 44}):
            print(f"- {pattern}: {result}")
        print("审计日志:", audit_log)
        """,
    ),
    _ex(
        "lib-complex-007-command-undo",
        "命令模式：编辑器的撤销与重做",
        "把插入和删除封装为命令对象，用两个栈实现撤销、重做和分支清理。",
        ["patterns", "classes", "text"],
        """
        class Document:
            def __init__(self, text=""):
                self.text = text

            def insert(self, position, value):
                self.text = self.text[:position] + value + self.text[position:]

            def delete(self, position, count):
                removed = self.text[position:position + count]
                self.text = self.text[:position] + self.text[position + count:]
                return removed

        class InsertCommand:
            def __init__(self, document, position, value):
                self.document = document
                self.position = position
                self.value = value

            def execute(self):
                self.document.insert(self.position, self.value)

            def undo(self):
                self.document.delete(self.position, len(self.value))

        class DeleteCommand:
            def __init__(self, document, position, count):
                self.document = document
                self.position = position
                self.count = count
                self.removed = ""

            def execute(self):
                self.removed = self.document.delete(self.position, self.count)

            def undo(self):
                self.document.insert(self.position, self.removed)

        class History:
            def __init__(self):
                self.undo_stack = []
                self.redo_stack = []

            def run(self, command):
                command.execute()
                self.undo_stack.append(command)
                self.redo_stack.clear()

            def undo(self):
                if not self.undo_stack:
                    return
                command = self.undo_stack.pop()
                command.undo()
                self.redo_stack.append(command)

            def redo(self):
                if not self.redo_stack:
                    return
                command = self.redo_stack.pop()
                command.execute()
                self.undo_stack.append(command)

        document = Document("Hello")
        history = History()
        history.run(InsertCommand(document, 5, " Python"))
        history.run(InsertCommand(document, 0, ">> "))
        print("编辑后:", document.text)
        history.undo()
        print("撤销一次:", document.text)
        history.undo()
        print("撤销两次:", document.text)
        history.redo()
        print("重做一次:", document.text)
        history.run(DeleteCommand(document, 0, 3))
        print("删除后:", document.text)
        print("重做栈已清空:", not history.redo_stack)
        """,
    ),
    _ex(
        "lib-complex-008-dependency-injection",
        "依赖注入容器：单例与循环检测",
        "实现带工厂注册、单例缓存和循环依赖检测的小型依赖注入容器。",
        ["patterns", "classes", "architecture"],
        """
        class Config:
            def __init__(self, environment):
                self.environment = environment

        class Database:
            def __init__(self, config):
                self.url = f"db://{config.environment}"

        class UserService:
            def __init__(self, database, config):
                self.database = database
                self.config = config

            def describe(self):
                return f"users on {self.database.url} ({self.config.environment})"

        class Container:
            def __init__(self):
                self.factories = {}
                self.singletons = {}
                self.instances = {}

            def register(self, name, factory, singleton=False):
                self.factories[name] = (factory, singleton)

            def resolve(self, name, chain=()):
                if name in chain:
                    cycle = " -> ".join(chain + (name,))
                    raise RuntimeError(f"检测到循环依赖: {cycle}")
                factory, singleton = self.factories[name]
                if singleton and name in self.instances:
                    return self.instances[name]
                instance = factory(self, chain + (name,))
                if singleton:
                    self.instances[name] = instance
                return instance

        container = Container()
        container.register("config", lambda c, chain: Config("production"), singleton=True)
        container.register("database", lambda c, chain: Database(c.resolve("config", chain)), singleton=True)
        container.register("users", lambda c, chain: UserService(c.resolve("database", chain), c.resolve("config", chain)))
        container.register("broken", lambda c, chain: c.resolve("broken", chain))

        service = container.resolve("users")
        print(service.describe())
        print("数据库是单例:", container.resolve("database") is container.resolve("database"))
        print("用户服务是新实例:", container.resolve("users") is not container.resolve("users"))
        try:
            container.resolve("broken")
        except RuntimeError as error:
            print("拒绝解析:", error)
        """,
    ),
    _ex(
        "lib-complex-009-middleware-pipeline",
        "中间件流水线：认证、缓存与审计",
        "用可组合的中间件包装请求处理器，演示横切关注点如何按顺序执行。",
        ["patterns", "functions", "architecture"],
        """
        def compose(handler, middlewares):
            for middleware in reversed(middlewares):
                handler = middleware(handler)
            return handler

        def audit(next_handler):
            def handle(request):
                response = next_handler(request)
                request.setdefault("audit", []).append(
                    f"{request['method']} {request['path']} -> {response['status']}"
                )
                return response
            return handle

        def auth(next_handler):
            def handle(request):
                if request.get("token") != "secret":
                    return {"status": 401, "body": "unauthorized"}
                request["user"] = "alice"
                return next_handler(request)
            return handle

        def cache(next_handler):
            store = {}

            def handle(request):
                key = (request["method"], request["path"])
                if key in store:
                    response = dict(store[key])
                    response["cached"] = True
                    return response
                response = next_handler(request)
                if response["status"] == 200:
                    store[key] = dict(response)
                return response

            return handle

        def route(request):
            return {
                "status": 200,
                "body": f"hello {request['user']} from {request['path']}",
            }

        pipeline = compose(route, [audit, auth, cache])
        requests = [
            {"method": "GET", "path": "/profile", "token": "bad"},
            {"method": "GET", "path": "/profile", "token": "secret"},
            {"method": "GET", "path": "/profile", "token": "secret"},
        ]
        for request in requests:
            response = pipeline(request)
            print("响应:", response)
            print("审计:", request.get("audit", []))
        """,
    ),
    _ex(
        "lib-complex-010-schema-validator",
        "声明式数据校验器",
        "用嵌套 schema 校验对象、数组、字符串和数字，并汇总所有字段错误。",
        ["validation", "dicts", "functions"],
        """
        def validate(value, schema, path="root"):
            errors = []
            expected = schema.get("type")
            type_map = {
                "object": dict,
                "array": list,
                "string": str,
                "boolean": bool,
            }
            if expected == "integer":
                if isinstance(value, bool) or not isinstance(value, int):
                    return [f"{path}: 期望整数"]
            elif expected == "number":
                if isinstance(value, bool) or not isinstance(value, (int, float)):
                    return [f"{path}: 期望数字"]
            elif expected and expected not in type_map:
                return [f"{path}: 未知类型 {expected}"]
            elif expected and not isinstance(value, type_map[expected]):
                return [f"{path}: 期望 {expected}"]

            if expected == "string":
                if "min_length" in schema and len(value) < schema["min_length"]:
                    errors.append(f"{path}: 长度不能小于 {schema['min_length']}")
                if "max_length" in schema and len(value) > schema["max_length"]:
                    errors.append(f"{path}: 长度不能大于 {schema['max_length']}")
            elif expected in {"integer", "number"}:
                if "minimum" in schema and value < schema["minimum"]:
                    errors.append(f"{path}: 不能小于 {schema['minimum']}")
                if "maximum" in schema and value > schema["maximum"]:
                    errors.append(f"{path}: 不能大于 {schema['maximum']}")
            elif expected == "object":
                for name in schema.get("required", []):
                    if name not in value:
                        errors.append(f"{path}.{name}: 缺少必填字段")
                for name, child_schema in schema.get("properties", {}).items():
                    if name in value:
                        errors.extend(
                            validate(value[name], child_schema, f"{path}.{name}")
                        )
            elif expected == "array":
                if "min_items" in schema and len(value) < schema["min_items"]:
                    errors.append(f"{path}: 元素不能少于 {schema['min_items']}")
                item_schema = schema.get("items")
                if item_schema:
                    for index, item in enumerate(value):
                        errors.extend(
                            validate(item, item_schema, f"{path}[{index}]")
                        )
            return errors

        schema = {
            "type": "object",
            "required": ["name", "age", "tags"],
            "properties": {
                "name": {"type": "string", "min_length": 2, "max_length": 20},
                "age": {"type": "integer", "minimum": 18, "maximum": 120},
                "tags": {
                    "type": "array",
                    "min_items": 1,
                    "items": {"type": "string", "min_length": 2},
                },
            },
        }
        records = [
            {"name": "Ada", "age": 36, "tags": ["math", "code"]},
            {"name": "L", "age": 17, "tags": []},
            {"name": "Grace", "age": "36", "tags": ["navy", 7]},
        ]
        for record in records:
            errors = validate(record, schema)
            print("记录:", record)
            print("错误:", errors if errors else "无")
        """,
    ),
    _ex(
        "lib-complex-011-sql-query-builder",
        "不可变 SQL 查询构建器",
        "用 frozen dataclass 链式构建 SELECT 语句，并校验标识符、收集参数。",
        ["sql", "dataclasses", "validation"],
        """
        import re
        from dataclasses import dataclass, field, replace

        IDENTIFIER = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")

        def identifier(name):
            if not IDENTIFIER.fullmatch(name):
                raise ValueError(f"非法标识符: {name!r}")
            return name

        @dataclass(frozen=True)
        class Query:
            table: str | None = None
            columns: tuple = ("*",)
            conditions: tuple = ()
            params: tuple = ()
            ordering: tuple = ()
            row_limit: int | None = None

            def select(self, *columns):
                checked = tuple(
                    "*" if column == "*" else identifier(column)
                    for column in columns
                )
                return replace(self, columns=checked)

            def from_table(self, table):
                return replace(self, table=identifier(table))

            def where(self, clause, *params):
                return replace(
                    self,
                    conditions=self.conditions + (clause,),
                    params=self.params + params,
                )

            def order_by(self, column, direction="ASC"):
                direction = direction.upper()
                if direction not in {"ASC", "DESC"}:
                    raise ValueError("排序方向必须是 ASC 或 DESC")
                return replace(
                    self,
                    ordering=self.ordering + (f"{identifier(column)} {direction}",),
                )

            def limit(self, count):
                if count < 0:
                    raise ValueError("LIMIT 不能为负数")
                return replace(self, row_limit=count)

            def build(self):
                if self.table is None:
                    raise ValueError("必须指定数据表")
                sql = (
                    "SELECT " + ", ".join(self.columns)
                    + " FROM " + self.table
                )
                if self.conditions:
                    sql += " WHERE " + " AND ".join(self.conditions)
                if self.ordering:
                    sql += " ORDER BY " + ", ".join(self.ordering)
                if self.row_limit is not None:
                    sql += " LIMIT ?"
                return sql, self.params + (
                    (self.row_limit,) if self.row_limit is not None else ()
                )

        query = (
            Query()
            .select("id", "title", "views")
            .from_table("snippets")
            .where("is_public = ?", 1)
            .where("views >= ?", 100)
            .order_by("views", "DESC")
            .limit(10)
        )
        sql, params = query.build()
        print(sql)
        print("参数:", params)
        print("原查询未被修改:", query.table == "snippets" and query.row_limit == 10)
        try:
            Query().from_table("snippets; DROP TABLE users")
        except ValueError as error:
            print("拦截注入:", error)
        """,
    ),
    _ex(
        "lib-complex-012-ast-interpreter",
        "AST 解释器：变量、条件与打印",
        "用 ast 模块解析受限的 Python 子集，只实现安全的赋值、算术、比较和打印。",
        ["ast", "interpreters", "classes"],
        """
        import ast
        import operator

        BINARY = {
            ast.Add: operator.add,
            ast.Sub: operator.sub,
            ast.Mult: operator.mul,
            ast.Div: operator.truediv,
            ast.Mod: operator.mod,
            ast.Pow: operator.pow,
        }
        COMPARE = {
            ast.Eq: operator.eq,
            ast.NotEq: operator.ne,
            ast.Lt: operator.lt,
            ast.LtE: operator.le,
            ast.Gt: operator.gt,
            ast.GtE: operator.ge,
        }

        class Interpreter:
            def __init__(self):
                self.environment = {}

            def run(self, source):
                tree = ast.parse(source, mode="exec")
                for statement in tree.body:
                    self.execute(statement)

            def execute(self, node):
                if isinstance(node, ast.Assign):
                    target = node.targets[0]
                    if not isinstance(target, ast.Name):
                        raise ValueError("只支持简单变量赋值")
                    self.environment[target.id] = self.evaluate(node.value)
                elif isinstance(node, ast.Expr):
                    value = self.evaluate(node.value)
                    if value is not None:
                        print(value)
                elif isinstance(node, ast.If):
                    body = node.body if self.evaluate(node.test) else node.orelse
                    for statement in body:
                        self.execute(statement)
                else:
                    raise ValueError(f"不支持的语句: {type(node).__name__}")

            def evaluate(self, node):
                if isinstance(node, ast.Constant):
                    return node.value
                if isinstance(node, ast.Name):
                    if node.id not in self.environment:
                        raise NameError(f"未定义变量: {node.id}")
                    return self.environment[node.id]
                if isinstance(node, ast.BinOp):
                    function = BINARY.get(type(node.op))
                    if function is None:
                        raise ValueError("不支持的运算符")
                    return function(
                        self.evaluate(node.left), self.evaluate(node.right)
                    )
                if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
                    return -self.evaluate(node.operand)
                if isinstance(node, ast.Compare):
                    left = self.evaluate(node.left)
                    for op, comparator in zip(node.ops, node.comparators):
                        right = self.evaluate(comparator)
                        function = COMPARE.get(type(op))
                        if function is None or not function(left, right):
                            return False
                        left = right
                    return True
                if isinstance(node, ast.BoolOp):
                    if isinstance(node.op, ast.And):
                        result = True
                        for value in node.values:
                            result = self.evaluate(value)
                            if not result:
                                return result
                        return result
                    if isinstance(node.op, ast.Or):
                        result = False
                        for value in node.values:
                            result = self.evaluate(value)
                            if result:
                                return result
                        return result
                    raise ValueError("不支持的布尔运算符")
                if isinstance(node, ast.Call):
                    if not isinstance(node.func, ast.Name) or node.func.id != "print":
                        raise ValueError("只允许调用 print")
                    values = [self.evaluate(argument) for argument in node.args]
                    print(*values)
                    return None
                raise ValueError(f"不支持的表达式: {type(node).__name__}")

        program = '''
        x = 2
        y = x * 3 + 1
        print("y =", y)
        if y > 5 and y < 20:
            print("范围正确")
        square = x ** 8
        print("平方:", square)
        '''
        interpreter = Interpreter()
        interpreter.run(program)
        print("最终变量:", interpreter.environment)
        """,
    ),
    _ex(
        "lib-complex-013-huffman-coding",
        "哈夫曼编码：压缩与解码",
        "根据字符频率构建哈夫曼树，生成前缀码并完成编码、解码和比特数统计。",
        ["compression", "trees", "heapq"],
        """
        import heapq
        from collections import Counter

        def build_tree(text):
            frequencies = Counter(text)
            heap = []
            counter = 0
            for character, frequency in sorted(frequencies.items()):
                heapq.heappush(heap, (frequency, counter, character))
                counter += 1
            while len(heap) > 1:
                left = heapq.heappop(heap)
                right = heapq.heappop(heap)
                heapq.heappush(
                    heap,
                    (left[0] + right[0], counter, (left[2], right[2])),
                )
                counter += 1
            return heap[0][2]

        def build_codes(node, prefix="", table=None):
            if table is None:
                table = {}
            if isinstance(node, str):
                table[node] = prefix or "0"
                return table
            left, right = node
            build_codes(left, prefix + "0", table)
            build_codes(right, prefix + "1", table)
            return table

        def decode(encoded, tree):
            if isinstance(tree, str):
                return tree * len(encoded)
            result = []
            node = tree
            for bit in encoded:
                node = node[0] if bit == "0" else node[1]
                if isinstance(node, str):
                    result.append(node)
                    node = tree
            return "".join(result)

        text = "abracadabra abracadabra"
        tree = build_tree(text)
        codes = build_codes(tree)
        encoded = "".join(codes[character] for character in text)
        decoded = decode(encoded, tree)

        print("原文:", text)
        print("编码表:", dict(sorted(codes.items())))
        print("编码后:", encoded)
        print("解码:", decoded)
        print("原始比特:", len(text) * 8, "压缩后比特:", len(encoded))
        """,
    ),
    _ex(
        "lib-complex-014-lzw-compression",
        "LZW 压缩：字典编码与还原",
        "实现 LZW 的编码和解码，用不断扩展的字典表示重复片段。",
        ["compression", "dicts", "algorithms"],
        """
        def compress(text):
            dictionary = {chr(code): code for code in range(256)}
            next_code = 256
            current = ""
            encoded = []
            for character in text:
                combined = current + character
                if combined in dictionary:
                    current = combined
                else:
                    encoded.append(dictionary[current])
                    dictionary[combined] = next_code
                    next_code += 1
                    current = character
            if current:
                encoded.append(dictionary[current])
            return encoded

        def decompress(codes):
            if not codes:
                return ""
            dictionary = {code: chr(code) for code in range(256)}
            next_code = 256
            previous = chr(codes[0])
            result = [previous]
            for code in codes[1:]:
                if code in dictionary:
                    entry = dictionary[code]
                elif code == next_code:
                    entry = previous + previous[0]
                else:
                    raise ValueError(f"无效编码: {code}")
                result.append(entry)
                dictionary[next_code] = previous + entry[0]
                next_code += 1
                previous = entry
            return "".join(result)

        text = "TOBEORNOTTOBEORTOBEORNOT"
        encoded = compress(text)
        decoded = decompress(encoded)
        print("原文:", text)
        print("编码:", encoded)
        print("解码:", decoded)
        print("原始长度:", len(text), "编码数量:", len(encoded))
        print("无损还原:", decoded == text)
        """,
    ),
    _ex(
        "lib-complex-015-merkle-tree",
        "默克尔树：根哈希与存在性证明",
        "用 SHA-256 构建默克尔树，生成某一片段的证明路径并独立验证。",
        ["hashing", "trees", "cryptography"],
        """
        from hashlib import sha256

        def digest(data):
            return sha256(data.encode("utf-8")).hexdigest()

        transactions = [
            "alice pays bob 10",
            "bob pays cara 4",
            "cara pays dan 7",
            "dan pays alice 2",
            "alice pays cara 1",
        ]
        levels = [[digest(item) for item in transactions]]
        while len(levels[-1]) > 1:
            current = levels[-1]
            if len(current) % 2:
                current = current + [current[-1]]
            levels.append([
                digest(current[index] + current[index + 1])
                for index in range(0, len(current), 2)
            ])
        root = levels[-1][0]

        def make_proof(index):
            proof = []
            for level in levels[:-1]:
                sibling = index ^ 1
                if sibling >= len(level):
                    sibling = index
                side = "left" if sibling < index else "right"
                proof.append((level[sibling], side))
                index //= 2
            return proof

        def verify(leaf, proof, expected_root):
            current = digest(leaf)
            for sibling, side in proof:
                if side == "left":
                    current = digest(sibling + current)
                else:
                    current = digest(current + sibling)
            return current == expected_root

        target_index = 2
        proof = make_proof(target_index)
        print("交易数量:", len(transactions))
        print("根哈希:", root)
        print("证明长度:", len(proof))
        for sibling, side in proof:
            print(f"- {side}: {sibling[:16]}...")
        print("验证目标:", verify(transactions[target_index], proof, root))
        print("篡改后验证:", verify("cara pays dan 70", proof, root))
        """,
    ),
    _ex(
        "lib-complex-016-hmac-pbkdf2",
        "密码派生与 HMAC 签名",
        "使用 PBKDF2 派生密钥、常数时间比较验证密码，并用 HMAC 检测消息篡改。",
        ["security", "hashing", "hmac"],
        """
        import hashlib
        import hmac

        password = "correct horse battery staple"
        salt = bytes.fromhex("00112233445566778899aabbccddeeff")
        iterations = 100_000

        def derive(candidate, salt_bytes):
            return hashlib.pbkdf2_hmac(
                "sha256",
                candidate.encode("utf-8"),
                salt_bytes,
                iterations,
                dklen=32,
            )

        stored = derive(password, salt)
        print("派生密钥:", stored.hex()[:32] + "...")
        print("正确密码:", hmac.compare_digest(stored, derive(password, salt)))
        print("错误密码:", hmac.compare_digest(stored, derive("wrong", salt)))
        print("更换盐:", hmac.compare_digest(stored, derive(password, salt + b"x")))

        key = b"demo-signing-key-not-for-production"
        message = b"transfer=100;to=alice"
        signature = hmac.new(key, message, hashlib.sha256).hexdigest()
        tampered = b"transfer=900;to=alice"
        print("签名:", signature[:32] + "...")
        print("原文验证:", hmac.compare_digest(
            signature, hmac.new(key, message, hashlib.sha256).hexdigest()
        ))
        print("篡改验证:", hmac.compare_digest(
            signature, hmac.new(key, tampered, hashlib.sha256).hexdigest()
        ))
        """,
    ),
    _ex(
        "lib-complex-017-toy-rsa",
        "教学用 RSA：模幂与密钥恢复",
        "用小素数演示 RSA 的密钥生成、模幂加密和解密，仅用于理解数学原理。",
        ["security", "math", "cryptography"],
        """
        def extended_gcd(a, b):
            if b == 0:
                return a, 1, 0
            divisor, x1, y1 = extended_gcd(b, a % b)
            return divisor, y1, x1 - (a // b) * y1

        def modular_inverse(number, modulus):
            divisor, x, _ = extended_gcd(number, modulus)
            if divisor != 1:
                raise ValueError("逆元不存在")
            return x % modulus

        p, q = 61, 53
        modulus = p * q
        phi = (p - 1) * (q - 1)
        public_exponent = 17
        private_exponent = modular_inverse(public_exponent, phi)

        message = "PYTHON"
        numbers = [ord(character) for character in message]
        ciphertext = [pow(number, public_exponent, modulus) for number in numbers]
        decrypted = "".join(
            chr(pow(number, private_exponent, modulus)) for number in ciphertext
        )

        print("p, q:", p, q)
        print("模数 n:", modulus)
        print("欧拉函数:", phi)
        print("公钥 e:", public_exponent)
        print("私钥 d:", private_exponent)
        print("密文前三个:", ciphertext[:3])
        print("解密结果:", decrypted)
        print("还原成功:", decrypted == message)
        print("注意: 小素数仅用于教学，不能用于真实加密。")
        """,
    ),
    _ex(
        "lib-complex-018-base64-codec",
        "手写 Base64 编解码",
        "通过位移和位缓冲实现 Base64 编码与解码，并与标准库结果对照。",
        ["encoding", "algorithms", "strings"],
        """
        import base64

        ALPHABET = (
            "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
            "abcdefghijklmnopqrstuvwxyz"
            "0123456789+/"
        )

        def encode(data):
            buffer = 0
            bits = 0
            output = []
            for byte in data:
                buffer = (buffer << 8) | byte
                bits += 8
                while bits >= 6:
                    bits -= 6
                    output.append(ALPHABET[(buffer >> bits) & 63])
            if bits:
                output.append(ALPHABET[(buffer << (6 - bits)) & 63])
            while len(output) % 4:
                output.append("=")
            return "".join(output)

        def decode(text):
            clean = text.rstrip("=")
            buffer = 0
            bits = 0
            output = bytearray()
            for character in clean:
                buffer = (buffer << 6) | ALPHABET.index(character)
                bits += 6
                if bits >= 8:
                    bits -= 8
                    output.append((buffer >> bits) & 255)
            return bytes(output)

        samples = [b"Python", b"hello world", bytes(range(10))]
        for sample in samples:
            encoded = encode(sample)
            decoded = decode(encoded)
            print("原始:", sample)
            print("编码:", encoded)
            print("还原:", decoded)
            print("与标准库一致:", encoded == base64.b64encode(sample).decode())
        """,
    ),
    _ex(
        "lib-complex-019-astar-grid",
        "A* 寻路：网格最短路径",
        "用曼哈顿启发式在带障碍网格中搜索最短路径，并重建访问顺序。",
        ["graphs", "search", "algorithms"],
        """
        import heapq

        grid = [
            [0, 0, 0, 0, 0, 0],
            [0, 1, 1, 0, 1, 0],
            [0, 0, 0, 0, 1, 0],
            [0, 1, 0, 1, 1, 0],
            [0, 1, 0, 0, 0, 0],
            [0, 0, 0, 1, 0, 1],
        ]
        start = (0, 0)
        goal = (5, 5)

        def astar(board, begin, end):
            rows, columns = len(board), len(board[0])
            def heuristic(point):
                return abs(point[0] - end[0]) + abs(point[1] - end[1])
            frontier = [(heuristic(begin), 0, begin)]
            best_cost = {begin: 0}
            parent = {begin: None}
            visited = 0
            while frontier:
                _, cost, current = heapq.heappop(frontier)
                if current == end:
                    path = []
                    while current is not None:
                        path.append(current)
                        current = parent[current]
                    return list(reversed(path)), cost, visited
                if cost > best_cost.get(current, float("inf")):
                    continue
                visited += 1
                for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
                    neighbor = (current[0] + dx, current[1] + dy)
                    if not (0 <= neighbor[0] < rows and 0 <= neighbor[1] < columns):
                        continue
                    if board[neighbor[0]][neighbor[1]] == 1:
                        continue
                    new_cost = cost + 1
                    if new_cost < best_cost.get(neighbor, float("inf")):
                        best_cost[neighbor] = new_cost
                        parent[neighbor] = current
                        priority = new_cost + heuristic(neighbor)
                        heapq.heappush(frontier, (priority, new_cost, neighbor))
            return None, None, visited

        path, cost, visited = astar(grid, start, goal)
        print("路径长度:", cost)
        print("访问节点:", visited)
        print("路径:", path)
        maze = [row[:] for row in grid]
        for row, column in path or []:
            maze[row][column] = "*"
        for row in maze:
            print("".join("*" if cell == "*" else "#" if cell else "." for cell in row))
        """,
    ),
    _ex(
        "lib-complex-020-n-queens",
        "N 皇后：回溯与剪枝",
        "用列、主对角线和副对角线集合剪枝，统计八皇后解法并输出第一个棋盘。",
        ["backtracking", "algorithms", "recursion"],
        """
        def solve_queens(size):
            solutions = 0
            first_solution = None
            columns = set()
            descending = set()
            ascending = set()
            placement = []

            def backtrack(row):
                nonlocal solutions, first_solution
                if row == size:
                    solutions += 1
                    if first_solution is None:
                        first_solution = placement.copy()
                    return
                for column in range(size):
                    if (
                        column in columns
                        or row - column in descending
                        or row + column in ascending
                    ):
                        continue
                    columns.add(column)
                    descending.add(row - column)
                    ascending.add(row + column)
                    placement.append(column)
                    backtrack(row + 1)
                    placement.pop()
                    ascending.remove(row + column)
                    descending.remove(row - column)
                    columns.remove(column)

            backtrack(0)
            return solutions, first_solution

        for size in (8,):
            count, first = solve_queens(size)
            print(f"{size} 皇后解法数:", count)
            for row in range(size):
                line = ["."] * size
                line[first[row]] = "Q"
                print(" ".join(line))
        """,
    ),
    _ex(
        "lib-complex-021-sudoku-solver",
        "数独求解器：回溯搜索",
        "读取一行 81 个字符的数独题，用合法性和递归回溯填满所有空格。",
        ["backtracking", "algorithms", "lists"],
        """
        puzzle = (
            "530070000"
            "600195000"
            "098000060"
            "800060003"
            "400803001"
            "700020006"
            "060000280"
            "000419005"
            "000080079"
        )
        board = [list(puzzle[row * 9:(row + 1) * 9]) for row in range(9)]

        def valid(row, column, number):
            for index in range(9):
                if board[row][index] == number:
                    return False
                if board[index][column] == number:
                    return False
            box_row, box_column = 3 * (row // 3), 3 * (column // 3)
            for current_row in range(box_row, box_row + 3):
                for current_column in range(box_column, box_column + 3):
                    if board[current_row][current_column] == number:
                        return False
            return True

        def find_empty():
            best = None
            best_options = None
            for row in range(9):
                for column in range(9):
                    if board[row][column] != "0":
                        continue
                    options = [
                        number for number in "123456789"
                        if valid(row, column, number)
                    ]
                    if best_options is None or len(options) < len(best_options):
                        best = (row, column)
                        best_options = options
                        if len(options) <= 1:
                            return best
            return best

        def solve():
            empty = find_empty()
            if empty is None:
                return True
            row, column = empty
            for number in "123456789":
                if valid(row, column, number):
                    board[row][column] = number
                    if solve():
                        return True
                    board[row][column] = "0"
            return False

        print("求解成功:", solve())
        for row in board:
            print(" ".join(row))
        """,
    ),
    _ex(
        "lib-complex-022-word-search",
        "单词搜索：棋盘 DFS",
        "在字符网格中用深度优先搜索查找多个单词，并返回每个字母的坐标路径。",
        ["backtracking", "search", "algorithms"],
        """
        board = [
            ["A", "B", "C", "E"],
            ["S", "F", "C", "S"],
            ["A", "D", "E", "E"],
        ]
        words = ["ABCCED", "SEE", "ABCB", "FACE"]

        def find(word):
            rows, columns = len(board), len(board[0])
            def dfs(row, column, index, path, visited):
                if index == len(word):
                    return path[:]
                if (
                    not (0 <= row < rows and 0 <= column < columns)
                    or (row, column) in visited
                    or board[row][column] != word[index]
                ):
                    return None
                visited.add((row, column))
                path.append((row, column))
                for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
                    result = dfs(
                        row + dx, column + dy, index + 1, path, visited
                    )
                    if result is not None:
                        return result
                path.pop()
                visited.remove((row, column))
                return None

            for row in range(rows):
                for column in range(columns):
                    result = dfs(row, column, 0, [], set())
                    if result is not None:
                        return result
            return None

        for word in words:
            path = find(word)
            if path is None:
                print(f"{word}: 未找到")
            else:
                print(f"{word}: {path}")
        """,
    ),
    _ex(
        "lib-complex-023-trie-autocomplete",
        "Trie 前缀树：自动补全",
        "实现插入、精确查找和按权重排序的前缀推荐，支持热词优先。",
        ["trees", "search", "classes"],
        """
        class TrieNode:
            __slots__ = ("children", "weight", "word")

            def __init__(self):
                self.children = {}
                self.weight = 0
                self.word = None

        class Autocomplete:
            def __init__(self):
                self.root = TrieNode()

            def insert(self, word, weight=1):
                node = self.root
                for character in word.lower():
                    node = node.children.setdefault(character, TrieNode())
                node.word = word
                node.weight = weight

            def search(self, word):
                node = self._walk(word.lower())
                return bool(node and node.word)

            def _walk(self, prefix):
                node = self.root
                for character in prefix:
                    if character not in node.children:
                        return None
                    node = node.children[character]
                return node

            def suggestions(self, prefix, limit=3):
                start = self._walk(prefix.lower())
                if start is None:
                    return []
                found = []
                def collect(node):
                    if node.word is not None:
                        found.append((node.weight, node.word))
                    for child in node.children.values():
                        collect(child)
                collect(start)
                found.sort(key=lambda item: (-item[0], item[1]))
                return [word for _, word in found[:limit]]

        trie = Autocomplete()
        for word, weight in [
            ("python", 100), ("pytest", 60), ("pyodide", 80),
            ("pandas", 90), ("pattern", 30), ("javascript", 70),
            ("java", 50), ("data", 40), ("database", 75),
        ]:
            trie.insert(word, weight)

        for prefix in ["py", "pa", "java", "da", "zz"]:
            print(f"{prefix}: {trie.suggestions(prefix)}")
        print("精确查找 python:", trie.search("python"))
        print("精确查找 pyt:", trie.search("pyt"))
        """,
    ),
    _ex(
        "lib-complex-024-segment-tree",
        "线段树：区间求和与点更新",
        "用完全二叉数组实现线段树，支持 O(log n) 的点更新和区间查询。",
        ["trees", "algorithms", "classes"],
        """
        class SegmentTree:
            def __init__(self, values):
                size = 1
                while size < len(values):
                    size *= 2
                self.size = size
                self.tree = [0] * (2 * size)
                for index, value in enumerate(values):
                    self.tree[size + index] = value
                for index in range(size - 1, 0, -1):
                    self.tree[index] = self.tree[2 * index] + self.tree[2 * index + 1]

            def update(self, index, value):
                position = self.size + index
                self.tree[position] = value
                position //= 2
                while position:
                    self.tree[position] = (
                        self.tree[2 * position] + self.tree[2 * position + 1]
                    )
                    position //= 2

            def query(self, left, right):
                left += self.size
                right += self.size
                total = 0
                while left <= right:
                    if left % 2 == 1:
                        total += self.tree[left]
                        left += 1
                    if right % 2 == 0:
                        total += self.tree[right]
                        right -= 1
                    left //= 2
                    right //= 2
                return total

        values = [2, 4, 6, 8, 10, 12, 14]
        tree = SegmentTree(values)
        print("数组:", values)
        print("区间 [1, 4]:", tree.query(1, 4))
        print("区间 [0, 6]:", tree.query(0, 6))
        tree.update(2, 60)
        print("更新索引 2 为 60")
        print("区间 [1, 4]:", tree.query(1, 4))
        print("单点 [2, 2]:", tree.query(2, 2))
        """,
    ),
    _ex(
        "lib-complex-025-fenwick-tree",
        "树状数组：前缀和与区间和",
        "实现树状数组的低位索引更新，支持快速单点修改、前缀和和区间和。",
        ["trees", "algorithms", "classes"],
        """
        class FenwickTree:
            def __init__(self, values):
                self.size = len(values)
                self.tree = [0] * (self.size + 1)
                for index, value in enumerate(values, start=1):
                    self.add(index, value)

            def add(self, index, delta):
                while index <= self.size:
                    self.tree[index] += delta
                    index += index & -index

            def prefix(self, count):
                total = 0
                index = count
                while index > 0:
                    total += self.tree[index]
                    index -= index & -index
                return total

            def range_sum(self, left, right):
                return self.prefix(right) - self.prefix(left - 1)

        values = [3, 1, 4, 1, 5, 9, 2, 6]
        tree = FenwickTree(values)
        print("数组:", values)
        print("前 4 项和:", tree.prefix(4))
        print("区间 [3, 7]:", tree.range_sum(3, 7))
        tree.add(2, 10)
        print("索引 2 增加 10 后:")
        print("前 4 项和:", tree.prefix(4))
        print("区间 [3, 7]:", tree.range_sum(3, 7))
        print("全部元素和:", tree.prefix(8))
        """,
    ),
    _ex(
        "lib-complex-026-max-flow",
        "最大流：Edmonds-Karp 与最小割",
        "在残量网络上反复寻找增广路径，计算网络最大流并输出对应的最小割边。",
        ["graphs", "algorithms", "collections"],
        """
        from collections import defaultdict, deque

        capacity = {
            "s": {"a": 10, "b": 10},
            "a": {"b": 2, "t": 8},
            "b": {"t": 10},
            "t": {},
        }
        residual = defaultdict(dict)
        for source_node, edges in capacity.items():
            for target_node, value in edges.items():
                residual[source_node][target_node] = value
                residual[target_node].setdefault(source_node, 0)

        def max_flow(source, sink):
            flow = 0
            while True:
                parent = {source: None}
                queue = deque([source])
                while queue and sink not in parent:
                    node = queue.popleft()
                    for neighbor, remaining in residual[node].items():
                        if remaining > 0 and neighbor not in parent:
                            parent[neighbor] = node
                            queue.append(neighbor)
                if sink not in parent:
                    break
                amount = float("inf")
                node = sink
                while parent[node] is not None:
                    previous = parent[node]
                    amount = min(amount, residual[previous][node])
                    node = previous
                node = sink
                while parent[node] is not None:
                    previous = parent[node]
                    residual[previous][node] -= amount
                    residual[node][previous] += amount
                    node = previous
                flow += amount

            reachable = {source}
            stack = [source]
            while stack:
                node = stack.pop()
                for neighbor, remaining in residual[node].items():
                    if remaining > 0 and neighbor not in reachable:
                        reachable.add(neighbor)
                        stack.append(neighbor)
            cut = [
                (node, neighbor)
                for node in reachable
                for neighbor in capacity.get(node, {})
                if neighbor not in reachable
            ]
            return flow, cut

        flow, cut = max_flow("s", "t")
        print("最大流:", flow)
        print("最小割边:", cut)
        print("割容量:", sum(capacity[node][neighbor] for node, neighbor in cut))
        """,
    ),
    _ex(
        "lib-complex-027-tsp-held-karp",
        "旅行商问题：Held-Karp 状态压缩",
        "用位掩码动态规划求解五座城市的最短闭合路线，并重建访问顺序。",
        ["dp", "graphs", "algorithms"],
        """
        cities = ["A", "B", "C", "D", "E"]
        distances = [
            [0, 10, 15, 20, 25],
            [10, 0, 35, 25, 30],
            [15, 35, 0, 30, 20],
            [20, 25, 30, 0, 15],
            [25, 30, 20, 15, 0],
        ]
        count = len(cities)
        full_mask = (1 << count) - 1
        table = {(1 << 0, 0): (0, [0])}

        for mask in range(1, full_mask + 1):
            for last in range(count):
                state = table.get((mask, last))
                if state is None:
                    continue
                cost, path = state
                for following in range(count):
                    if mask & (1 << following):
                        continue
                    new_mask = mask | (1 << following)
                    new_cost = cost + distances[last][following]
                    new_path = path + [following]
                    key = (new_mask, following)
                    if key not in table or new_cost < table[key][0]:
                        table[key] = (new_cost, new_path)

        best_cost = float("inf")
        best_path = None
        for last in range(1, count):
            state = table.get((full_mask, last))
            if state is None:
                continue
            cost, path = state
            total = cost + distances[last][0]
            if total < best_cost:
                best_cost = total
                best_path = path + [0]

        print("城市:", cities)
        print("最短距离:", best_cost)
        print("访问顺序:", " -> ".join(cities[index] for index in best_path))
        for index in range(len(best_path) - 1):
            first, second = best_path[index], best_path[index + 1]
            print(f"{cities[first]} -> {cities[second]}: {distances[first][second]}")
        """,
    ),
    _ex(
        "lib-complex-028-minimax-tic-tac-toe",
        "井字棋：极小化极大搜索",
        "用 minimax 评估棋盘，让 X 在必须取胜的局面中选择立即获胜的位置。",
        ["minimax", "games", "recursion"],
        """
        LINES = [
            (0, 1, 2), (3, 4, 5), (6, 7, 8),
            (0, 3, 6), (1, 4, 7), (2, 5, 8),
            (0, 4, 8), (2, 4, 6),
        ]

        def winner(state):
            for first, second, third in LINES:
                if state[first] != " " and state[first] == state[second] == state[third]:
                    return state[first]
            if " " not in state:
                return "draw"
            return None

        def minimax(state, player, depth=0):
            outcome = winner(state)
            if outcome == "X":
                return 10 - depth
            if outcome == "O":
                return depth - 10
            if outcome == "draw":
                return 0

            if player == "X":
                best = -100
                for index in range(9):
                    if state[index] == " ":
                        state[index] = "X"
                        best = max(best, minimax(state, "O", depth + 1))
                        state[index] = " "
                return best
            best = 100
            for index in range(9):
                if state[index] == " ":
                    state[index] = "O"
                    best = min(best, minimax(state, "X", depth + 1))
                    state[index] = " "
            return best

        board = ["X", "X", " ", "O", "O", " ", " ", " ", " "]
        scores = []
        for index in range(9):
            if board[index] == " ":
                board[index] = "X"
                score = minimax(board, "O", 1)
                board[index] = " "
                scores.append((score, index))

        scores.sort(key=lambda item: (-item[0], item[1]))
        best_score, best_move = scores[0]
        board[best_move] = "X"
        print("候选位置的分数:", scores)
        print("最佳落子索引:", best_move)
        print("预期分数:", best_score)
        for row in range(3):
            print(" | ".join(board[row * 3:(row + 1) * 3]))
        """,
    ),
    _ex(
        "lib-complex-029-kmeans-clustering",
        "K-means 聚类：迭代与收敛",
        "用固定的初始中心运行 K-means，重复分配和更新直到中心不再变化。",
        ["clustering", "algorithms", "math"],
        """
        points = [
            (1.0, 1.0), (1.5, 2.0), (3.0, 4.0),
            (5.0, 7.0), (3.5, 5.0), (4.5, 5.0),
            (3.5, 4.5), (6.0, 8.0),
        ]
        centers = [(1.0, 1.0), (6.0, 8.0)]

        def squared_distance(first, second):
            return (first[0] - second[0]) ** 2 + (first[1] - second[1]) ** 2

        for iteration in range(1, 11):
            groups = [[], []]
            labels = []
            for point in points:
                index = min(
                    range(len(centers)),
                    key=lambda center_index: squared_distance(
                        point, centers[center_index]
                    ),
                )
                groups[index].append(point)
                labels.append(index)

            def average(group, coordinate):
                return sum(point[coordinate] for point in group) / len(group)

            new_centers = [
                (average(group, 0), average(group, 1)) if group else centers[index]
                for index, group in enumerate(groups)
            ]
            print(f"第 {iteration} 轮中心:", [
                (round(x, 2), round(y, 2)) for x, y in new_centers
            ])
            print("分组大小:", [len(group) for group in groups])
            if new_centers == centers:
                print("已收敛")
                break
            centers = new_centers

        print("最终标签:", labels)
        print("最终中心:", [(round(x, 2), round(y, 2)) for x, y in centers])
        """,
    ),
    _ex(
        "lib-complex-030-linear-regression",
        "一元线性回归：最小二乘",
        "手工计算斜率、截距、预测值和决定系数 R²，不依赖第三方统计库。",
        ["statistics", "math", "algorithms"],
        """
        xs = [1, 2, 3, 4, 5, 6]
        ys = [2.1, 3.9, 6.2, 8.1, 10.2, 11.8]

        mean_x = sum(xs) / len(xs)
        mean_y = sum(ys) / len(ys)
        numerator = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys))
        denominator = sum((x - mean_x) ** 2 for x in xs)
        slope = numerator / denominator
        intercept = mean_y - slope * mean_x

        predictions = [slope * x + intercept for x in xs]
        residuals = [(y - prediction) ** 2 for y, prediction in zip(ys, predictions)]
        ss_res = sum(residuals)
        ss_tot = sum((y - mean_y) ** 2 for y in ys)
        r_squared = 1 - ss_res / ss_tot

        print(f"斜率: {slope:.4f}")
        print(f"截距: {intercept:.4f}")
        for x, actual, predicted in zip(xs, ys, predictions):
            print(f"x={x}: 实际 {actual}, 预测 {predicted:.3f}")
        print(f"R²: {r_squared:.4f}")
        print(f"x=7 的预测: {slope * 7 + intercept:.3f}")
        """,
    ),
    _ex(
        "lib-complex-031-naive-bayes",
        "朴素贝叶斯：文本分类",
        "用词频和拉普拉斯平滑训练一个二分类器，并比较测试句子的对数概率。",
        ["classification", "statistics", "text"],
        """
        import math
        from collections import Counter, defaultdict

        documents = [
            ("I love Python", "tech"),
            ("Python is great", "tech"),
            ("I write Python code", "tech"),
            ("I love coffee", "food"),
            ("coffee and cake", "food"),
            ("fresh coffee is great", "food"),
        ]
        class_counts = Counter(label for _, label in documents)
        token_counts = defaultdict(Counter)
        vocabulary = set()
        for text, label in documents:
            tokens = text.lower().split()
            vocabulary.update(tokens)
            token_counts[label].update(tokens)

        def predict(text):
            tokens = text.lower().split()
            scores = {}
            for label in class_counts:
                score = math.log(class_counts[label] / len(documents))
                total = sum(token_counts[label].values())
                for token in tokens:
                    score += math.log(
                        (token_counts[label][token] + 1)
                        / (total + len(vocabulary))
                    )
                scores[label] = score
            best = max(scores, key=scores.get)
            return best, scores

        tests = ["I love Python", "coffee and cake", "Python coffee", "great food"]
        for sample in tests:
            label, scores = predict(sample)
            print(f"{sample!r}: {label}")
            for name, score in sorted(scores.items()):
                print(f"  {name}: {score:.4f}")
        print("词表大小:", len(vocabulary))
        print("类别计数:", dict(class_counts))
        """,
    ),
    _ex(
        "lib-complex-032-monte-carlo-pi",
        "蒙特卡洛估算圆周率",
        "在单位正方形内撒点，用落入四分之一圆的比例估算 π，并观察误差。",
        ["simulation", "random", "math"],
        """
        import math
        import random

        def estimate(samples, seed):
            rng = random.Random(seed)
            inside = 0
            for _ in range(samples):
                x = rng.random()
                y = rng.random()
                if x * x + y * y <= 1.0:
                    inside += 1
            return 4 * inside / samples

        print("真实 π:", math.pi)
        for samples in (1_000, 10_000, 100_000):
            estimate_value = estimate(samples, 2026)
            error = abs(estimate_value - math.pi)
            print(f"{samples:>6} 个样本: {estimate_value:.6f}, 误差 {error:.6f}")
        print("样本越多，估计通常越稳定，但结果仍受随机性影响。")
        """,
    ),
    _ex(
        "lib-complex-033-runge-kutta",
        "四阶 Runge-Kutta 解微分方程",
        "用 RK4 数值求解 y'=-2y，并与解析解 exp(-2x) 比较误差。",
        ["numerics", "math", "algorithms"],
        """
        from math import exp

        def derivative(x, y):
            return -2 * y

        def rk4_step(x, y, step):
            k1 = derivative(x, y)
            k2 = derivative(x + step / 2, y + step * k1 / 2)
            k3 = derivative(x + step / 2, y + step * k2 / 2)
            k4 = derivative(x + step, y + step * k3)
            return y + step * (k1 + 2 * k2 + 2 * k3 + k4) / 6

        x = 0.0
        y = 1.0
        step = 0.2
        print("x       RK4       精确解      误差")
        for _ in range(6):
            exact = exp(-2 * x)
            print(f"{x:.1f}    {y:.6f}   {exact:.6f}   {abs(y - exact):.2e}")
            y = rk4_step(x, y, step)
            x += step
        exact = exp(-2 * x)
        print(f"{x:.1f}    {y:.6f}   {exact:.6f}   {abs(y - exact):.2e}")
        """,
    ),
    _ex(
        "lib-complex-034-matrix-inverse",
        "高斯消元求逆矩阵",
        "用部分主元高斯-约当消元求矩阵逆，并验证 A 与逆矩阵的乘积。",
        ["linear-algebra", "math", "algorithms"],
        """
        def inverse(matrix):
            size = len(matrix)
            augmented = [
                [float(value) for value in row]
                + [1.0 if row_index == column else 0.0 for column in range(size)]
                for row_index, row in enumerate(matrix)
            ]
            for column in range(size):
                pivot = max(
                    range(column, size),
                    key=lambda row: abs(augmented[row][column]),
                )
                if abs(augmented[pivot][column]) < 1e-12:
                    raise ValueError("矩阵不可逆")
                augmented[column], augmented[pivot] = augmented[pivot], augmented[column]
                divisor = augmented[column][column]
                augmented[column] = [
                    value / divisor for value in augmented[column]
                ]
                for row in range(size):
                    if row == column:
                        continue
                    factor = augmented[row][column]
                    augmented[row] = [
                        current - factor * pivot_value
                        for current, pivot_value in zip(
                            augmented[row], augmented[column]
                        )
                    ]
            return [row[size:] for row in augmented]

        def multiply(left, right):
            return [
                [
                    sum(left[row][k] * right[k][column] for k in range(len(right)))
                    for column in range(len(right[0]))
                ]
                for row in range(len(left))
            ]

        matrix = [[4, 7], [2, 6]]
        inv = inverse(matrix)
        product = multiply(matrix, inv)
        error = max(
            abs(product[row][column] - (1.0 if row == column else 0.0))
            for row in range(2)
            for column in range(2)
        )
        print("原矩阵:", matrix)
        for row in inv:
            print("逆矩阵行:", [round(value, 4) for value in row])
        for row in product:
            print("乘积行:", [round(value, 6) for value in row])
        print("最大误差:", f"{error:.2e}")
        """,
    ),
    _ex(
        "lib-complex-035-polynomial-operations",
        "多项式类：加法、乘法与求导",
        "用 Fraction 保证系数精确，实现多项式的加、乘、求导、求值和可读输出。",
        ["math", "classes", "operators"],
        """
        from fractions import Fraction

        class Polynomial:
            def __init__(self, *coefficients):
                values = [Fraction(value) for value in coefficients]
                while len(values) > 1 and values[-1] == 0:
                    values.pop()
                self.coefficients = tuple(values)

            def __add__(self, other):
                size = max(len(self.coefficients), len(other.coefficients))
                return Polynomial(*[
                    (self.coefficients[index] if index < len(self.coefficients)
                     else 0)
                    + (other.coefficients[index] if index < len(other.coefficients)
                       else 0)
                    for index in range(size)
                ])

            def __mul__(self, other):
                result = [Fraction(0)] * (
                    len(self.coefficients) + len(other.coefficients) - 1
                )
                for left_index, left_value in enumerate(self.coefficients):
                    for right_index, right_value in enumerate(other.coefficients):
                        result[left_index + right_index] += left_value * right_value
                return Polynomial(*result)

            def derivative(self):
                if len(self.coefficients) == 1:
                    return Polynomial(0)
                return Polynomial(*[
                    coefficient * power
                    for power, coefficient in enumerate(self.coefficients)
                    if power > 0
                ])

            def __call__(self, value):
                total = Fraction(0)
                for coefficient in reversed(self.coefficients):
                    total = total * value + coefficient
                return total

            def __repr__(self):
                terms = []
                for power in range(len(self.coefficients) - 1, -1, -1):
                    coefficient = self.coefficients[power]
                    if coefficient == 0:
                        continue
                    if power == 0:
                        terms.append(str(coefficient))
                    elif power == 1:
                        terms.append("x" if coefficient == 1 else f"{coefficient}x")
                    else:
                        terms.append(
                            f"x^{power}" if coefficient == 1
                            else f"{coefficient}x^{power}"
                        )
                return " + ".join(terms) if terms else "0"

        first = Polynomial(1, 2, 3)
        second = Polynomial(0, 1, -1)
        print("P(x):", first)
        print("Q(x):", second)
        print("P + Q:", first + second)
        print("P * Q:", first * second)
        print("P':", first.derivative())
        print("P(2):", first(2))
        print("Q(3):", second(3))
        """,
    ),
    _ex(
        "lib-complex-036-path-router",
        "路径路由器：动态参数匹配",
        "把带 `:id` 的路由模板编译为正则，分发请求并提取路径参数。",
        ["routing", "regex", "classes"],
        """
        import re

        class Router:
            def __init__(self):
                self.routes = []

            def add(self, method, pattern, handler):
                parts = []
                for segment in pattern.strip("/").split("/"):
                    if segment.startswith(":"):
                        parts.append(f"(?P<{segment[1:]}>[^/]+)")
                    else:
                        parts.append(re.escape(segment))
                regex = re.compile("^/" + "/".join(parts) + "$")
                self.routes.append((method.upper(), regex, handler))

            def dispatch(self, method, path):
                for route_method, regex, handler in self.routes:
                    if route_method != method.upper():
                        continue
                    match = regex.match(path)
                    if match:
                        return handler(**match.groupdict())
                return {"status": 404, "body": "not found"}

        def user_detail(id):
            return {"status": 200, "body": f"用户 {id}"}

        def post_detail(slug):
            return {"status": 200, "body": f"文章 {slug}"}

        def health():
            return {"status": 200, "body": "ok"}

        router = Router()
        router.add("GET", "/health", health)
        router.add("GET", "/users/:id", user_detail)
        router.add("GET", "/posts/:slug", post_detail)

        requests = [
            ("GET", "/health"),
            ("GET", "/users/42"),
            ("GET", "/posts/python-tips"),
            ("POST", "/users/42"),
            ("GET", "/users/42/followers"),
        ]
        for method, path in requests:
            print(method, path, "=>", router.dispatch(method, path))
        """,
    ),
    _ex(
        "lib-complex-037-double-entry-ledger",
        "复式记账：平衡校验与试算表",
        "用借贷平衡约束记录交易，重放交易得到各账户余额并生成试算表。",
        ["accounting", "dataclasses", "decimal"],
        """
        from dataclasses import dataclass, field
        from decimal import Decimal

        @dataclass
        class Transaction:
            description: str
            entries: list

        class Ledger:
            def __init__(self):
                self.balances = {}
                self.transactions = []

            def post(self, transaction):
                debits = sum(
                    (entry[1] for entry in transaction.entries), Decimal("0")
                )
                credits = sum(
                    (entry[2] for entry in transaction.entries), Decimal("0")
                )
                if debits != credits:
                    raise ValueError(
                        f"交易不平衡: 借方 {debits}, 贷方 {credits}"
                    )
                for account, debit, credit in transaction.entries:
                    self.balances[account] = (
                        self.balances.get(account, Decimal("0")) + debit - credit
                    )
                self.transactions.append(transaction)

            def trial_balance(self):
                return dict(sorted(self.balances.items()))

        ledger = Ledger()
        ledger.post(Transaction("初始投资", [
            ("现金", Decimal("1000"), Decimal("0")),
            ("实收资本", Decimal("0"), Decimal("1000")),
        ]))
        ledger.post(Transaction("购买设备", [
            ("设备", Decimal("300"), Decimal("0")),
            ("现金", Decimal("0"), Decimal("300")),
        ]))
        ledger.post(Transaction("销售收入", [
            ("现金", Decimal("200"), Decimal("0")),
            ("营业收入", Decimal("0"), Decimal("200")),
        ]))
        ledger.post(Transaction("支付租金", [
            ("租金费用", Decimal("100"), Decimal("0")),
            ("现金", Decimal("0"), Decimal("100")),
        ]))

        print("交易数量:", len(ledger.transactions))
        for account, balance in ledger.trial_balance().items():
            print(f"{account:<8} {balance:>8}")
        print("试算表合计:", sum(ledger.balances.values()))
        try:
            ledger.post(Transaction("错误交易", [
                ("现金", Decimal("50"), Decimal("0")),
                ("收入", Decimal("0"), Decimal("40")),
            ]))
        except ValueError as error:
            print("拒绝不平衡交易:", error)
        """,
    ),
    _ex(
        "lib-complex-038-discrete-event-simulation",
        "离散事件模拟：银行排队",
        "用事件堆和等待队列模拟客户到达与服务过程，统计等待时间和柜台利用率。",
        ["simulation", "heapq", "collections"],
        """
        import heapq
        from collections import deque

        arrivals = [0.0, 1.5, 2.2, 4.0, 4.8, 7.0]
        services = [2.0, 1.0, 1.5, 0.5, 2.5, 1.0]
        events = [
            (arrivals[customer], customer, "arrive", customer)
            for customer in range(len(arrivals))
        ]
        heapq.heapify(events)
        waiting = deque()
        waits = {}
        server_free = 0.0
        sequence = len(arrivals) + 10
        log = []

        while events:
            time, _, kind, customer = heapq.heappop(events)
            if kind == "arrive":
                if time >= server_free:
                    start = time
                    server_free = time + services[customer]
                    waits[customer] = 0.0
                    sequence += 1
                    heapq.heappush(
                        events, (server_free, sequence, "done", customer)
                    )
                    log.append(f"{time:5.2f} 客户 {customer} 到达并立即办理")
                else:
                    waiting.append(customer)
                    log.append(f"{time:5.2f} 客户 {customer} 到达，开始排队")
            else:
                log.append(f"{time:5.2f} 客户 {customer} 办理完成")
                if waiting:
                    following = waiting.popleft()
                    waits[following] = time - arrivals[following]
                    server_free = time + services[following]
                    sequence += 1
                    heapq.heappush(
                        events, (server_free, sequence, "done", following)
                    )

        for line in log:
            print(line)
        print("等待时间:", {key: round(value, 2) for key, value in waits.items()})
        print("平均等待:", round(sum(waits.values()) / len(waits), 2))
        print("最后完成时间:", round(server_free, 2))
        """,
    ),
    _ex(
        "lib-complex-039-spreadsheet-engine",
        "电子表格引擎：公式与依赖求值",
        "解析 `=A1+B1` 形式的公式，递归求值单元格缓存，并检测循环引用。",
        ["interpreter", "regex", "ast"],
        """
        import ast
        import re

        cells = {
            "A1": "10",
            "B1": "20",
            "C1": "=A1+B1",
            "A2": "5",
            "C2": "=C1*A2",
            "C3": "=C2+1",
            "D1": "=D2",
            "D2": "=D1",
        }
        reference_pattern = re.compile(r"[A-Z]+[0-9]+")
        cache = {}
        operations = {
            ast.Add: lambda left, right: left + right,
            ast.Sub: lambda left, right: left - right,
            ast.Mult: lambda left, right: left * right,
            ast.Div: lambda left, right: left / right,
        }

        def evaluate(reference, stack=()):
            if reference in cache:
                return cache[reference]
            if reference in stack:
                raise ValueError(f"循环引用: {' -> '.join(stack + (reference,))}")
            if reference not in cells:
                raise KeyError(reference)
            raw = cells[reference]
            if not raw.startswith("="):
                value = float(raw) if "." in raw else int(raw)
                cache[reference] = value
                return value

            expression = raw[1:]
            for name in sorted(set(reference_pattern.findall(expression))):
                value = evaluate(name, stack + (reference,))
                expression = re.sub(r"\\b" + name + r"\\b", str(value), expression)

            tree = ast.parse(expression, mode="eval")
            def calculate(node):
                if isinstance(node, ast.Constant) and isinstance(
                    node.value, (int, float)
                ):
                    return node.value
                if isinstance(node, ast.BinOp):
                    function = operations.get(type(node.op))
                    if function is None:
                        raise ValueError("不支持的公式运算符")
                    return function(
                        calculate(node.left), calculate(node.right)
                    )
                raise ValueError(f"不支持的公式节点: {type(node).__name__}")

            value = calculate(tree.body)
            cache[reference] = value
            return value

        for reference in ["A1", "B1", "C1", "A2", "C2", "C3"]:
            print(f"{reference} = {evaluate(reference)}")
        print("缓存:", cache)
        try:
            evaluate("D1")
        except ValueError as error:
            print("公式错误:", error)
        """,
    ),
    _ex(
        "lib-complex-040-mini-orm",
        "内存 ORM：模型、查询与更新",
        "用 dataclass 定义模型，实现插入、条件过滤、排序和更新的内存表。",
        ["orm", "dataclasses", "data"],
        """
        from dataclasses import asdict, dataclass

        @dataclass
        class User:
            id: int
            name: str
            age: int
            active: bool = True

        class Table:
            def __init__(self, model):
                self.model = model
                self.rows = []
                self.next_id = 1

            def insert(self, **values):
                row = self.model(id=self.next_id, **values)
                self.next_id += 1
                self.rows.append(row)
                return row

            def all(self):
                return list(self.rows)

            def filter(self, **criteria):
                return [
                    row for row in self.rows
                    if all(
                        getattr(row, field) == expected
                        for field, expected in criteria.items()
                    )
                ]

            def order_by(self, field, reverse=False):
                return sorted(
                    self.rows,
                    key=lambda row: getattr(row, field),
                    reverse=reverse,
                )

            def update(self, row_id, **values):
                for row in self.rows:
                    if row.id == row_id:
                        for field, value in values.items():
                            setattr(row, field, value)
                        return row
                return None

        users = Table(User)
        users.insert(name="Ada", age=36)
        users.insert(name="Linus", age=54)
        users.insert(name="Grace", age=85, active=False)
        users.insert(name="Bob", age=28)

        print("全部用户:")
        for row in users.all():
            print(asdict(row))
        print("活跃且年龄大于 30:")
        for row in users.filter(active=True):
            if row.age > 30:
                print(asdict(row))
        print("按年龄降序:", [row.name for row in users.order_by("age", reverse=True)])
        users.update(4, active=False, age=29)
        print("更新后的 Bob:", asdict(users.filter(name="Bob")[0]))
        """,
    ),
    _ex(
        "lib-complex-041-dependency-resolver",
        "依赖解析：版本约束回溯",
        "实现简单的语义版本约束和回溯解析器，为应用选择一组兼容的依赖版本。",
        ["packaging", "backtracking", "algorithms"],
        """
        registry = {
            "app": {"1.0.0": {"core": "^1.0", "db": "^1.0"}},
            "core": {"1.0.0": {}, "1.2.0": {}},
            "db": {
                "1.0.0": {"core": "^1.0"},
                "2.0.0": {"core": "^1.2"},
            },
            "cache": {"0.9.0": {}, "1.1.0": {}},
        }

        def parse_version(text):
            return tuple(int(part) for part in text.split("."))

        def satisfies(version, constraint):
            candidate = parse_version(version)
            if constraint.startswith("^"):
                minimum = parse_version(constraint[1:])
                return candidate >= minimum and candidate[0] == minimum[0]
            if constraint.startswith(">="):
                return candidate >= parse_version(constraint[2:])
            if constraint.startswith("<="):
                return candidate <= parse_version(constraint[2:])
            if constraint.startswith("=="):
                return candidate == parse_version(constraint[2:])
            return candidate == parse_version(constraint)

        def resolve(name, constraint, chosen, stack=()):
            if name in chosen:
                if satisfies(chosen[name], constraint):
                    return dict(chosen)
                return None
            if name in stack:
                return None
            versions = [
                version for version in registry.get(name, {})
                if satisfies(version, constraint)
            ]
            if not versions:
                return None
            for version in sorted(versions, key=parse_version, reverse=True):
                current = dict(chosen)
                current[name] = version
                success = True
                for dependency, rule in registry[name][version].items():
                    result = resolve(
                        dependency, rule, current, stack + (name,)
                    )
                    if result is None:
                        success = False
                        break
                    current = result
                if success:
                    return current
            return None

        for constraint in ["^1.0", "^2.0"]:
            result = resolve("app", constraint, {})
            print(f"app {constraint}:", result if result else "无解")
        print("db 单独解析:", resolve("db", "^2.0", {}))
        print("不存在的缓存约束:", resolve("cache", "^3.0", {}))
        """,
    ),
    _ex(
        "lib-complex-042-worker-pool-simulation",
        "工作池模拟：任务分配与利用率",
        "用最小堆维护空闲工作者，按到达顺序分配任务，统计完成时间和利用率。",
        ["simulation", "heapq", "scheduling"],
        """
        import heapq

        tasks = [
            ("ETL", 4.0),
            ("渲染图表", 2.0),
            ("建立索引", 3.0),
            ("发送通知", 1.0),
            ("生成报表", 2.0),
            ("清理缓存", 1.0),
            ("训练模型", 5.0),
        ]
        workers = [(0.0, f"worker-{index}") for index in range(1, 4)]
        heapq.heapify(workers)
        assignments = []
        makespan = 0.0

        for name, duration in tasks:
            free_at, worker = heapq.heappop(workers)
            start = free_at
            finish = start + duration
            assignments.append((worker, name, start, finish))
            heapq.heappush(workers, (finish, worker))
            makespan = max(makespan, finish)

        print("分配结果:")
        for worker, name, start, finish in assignments:
            print(f"{worker}: {name:<8} {start:>4.1f} -> {finish:>4.1f}")
        busy = sum(duration for _, duration in tasks)
        utilization = busy / (len(workers) * makespan)
        print("总工作量:", busy)
        print("完工时间:", makespan)
        print("平均利用率:", f"{utilization:.1%}")
        print("最终空闲时间:", sorted((time, worker) for time, worker in workers))
        """,
    ),
    _ex(
        "lib-complex-043-text-adventure",
        "文字冒险：状态机与命令解析",
        "用房间图、物品状态和命令解析实现一个可重复运行的小型文字冒险。",
        ["games", "state", "parsing"],
        """
        rooms = {
            "hall": {
                "name": "大厅",
                "description": "一座安静的大厅，北边是图书馆，东边是花园。",
                "exits": {"north": "library", "east": "garden"},
                "items": ["灯"],
            },
            "library": {
                "name": "图书馆",
                "description": "书架上落满灰尘，桌上放着一本旧书。",
                "exits": {"south": "hall"},
                "items": ["旧书"],
            },
            "garden": {
                "name": "花园",
                "description": "花园里有一口井，井边开着一朵蓝色的花。",
                "exits": {"west": "hall"},
                "items": ["蓝花"],
            },
        }
        state = {"room": "hall", "inventory": []}

        def show_room():
            room = rooms[state["room"]]
            print(f"位置: {room['name']}")
            print(room["description"])
            if room["items"]:
                print("可见物品:", "、".join(room["items"]))

        def handle(command):
            words = command.lower().split()
            if not words:
                return
            action = words[0]
            room = rooms[state["room"]]
            if action == "look":
                show_room()
            elif action == "go":
                direction = words[1] if len(words) > 1 else ""
                if direction not in room["exits"]:
                    print("这里没有这个方向。")
                    return
                state["room"] = room["exits"][direction]
                print(f"你向{direction}走去。")
                show_room()
            elif action == "take":
                item = " ".join(words[1:])
                if item in room["items"]:
                    room["items"].remove(item)
                    state["inventory"].append(item)
                    print(f"你拿起了{item}。")
                else:
                    print("这里没有这个物品。")
            elif action == "inventory":
                print("背包:", "、".join(state["inventory"]) or "空")
            else:
                print("可用命令: look, go <方向>, take <物品>, inventory")

        for command in [
            "look",
            "take 灯",
            "go north",
            "look",
            "take 旧书",
            "inventory",
            "go south",
            "go east",
            "inventory",
        ]:
            print(f"> {command}")
            handle(command)
        """,
    ),
    _ex(
        "lib-complex-044-ttl-lru-cache",
        "带过期时间的 LRU 缓存",
        "实现同时具备 TTL 和 LRU 淘汰策略的缓存，并用可注入时钟进行确定性测试。",
        ["cache", "classes", "time"],
        """
        from collections import OrderedDict

        class TTLCache:
            def __init__(self, capacity, clock):
                self.capacity = capacity
                self.clock = clock
                self.data = OrderedDict()
                self.hits = 0
                self.misses = 0

            def _purge(self):
                now = self.clock()
                expired = [
                    key for key, (expires, _) in self.data.items()
                    if expires <= now
                ]
                for key in expired:
                    self.data.pop(key)

            def put(self, key, value, ttl):
                self._purge()
                if key in self.data:
                    self.data.move_to_end(key)
                elif len(self.data) >= self.capacity:
                    self.data.popitem(last=False)
                self.data[key] = (self.clock() + ttl, value)

            def get(self, key):
                self._purge()
                if key not in self.data:
                    self.misses += 1
                    return None
                self.hits += 1
                self.data.move_to_end(key)
                return self.data[key][1]

            def snapshot(self):
                return {
                    key: value for key, (_, value) in self.data.items()
                }

        now = [0.0]
        cache = TTLCache(2, lambda: now[0])
        cache.put("a", "alpha", 2)
        cache.put("b", "beta", 5)
        print("t=0:", cache.get("a"), cache.get("b"))
        now[0] = 1.5
        print("t=1.5:", cache.get("a"))
        now[0] = 2.5
        print("t=2.5 a 已过期:", cache.get("a"))
        cache.put("c", "gamma", 3)
        print("t=2.5 快照:", cache.snapshot())
        now[0] = 4.0
        cache.put("d", "delta", 10)
        print("t=4.0 快照:", cache.snapshot())
        print("命中/未命中:", cache.hits, cache.misses)
        """,
    ),
    _ex(
        "lib-complex-045-token-bucket",
        "令牌桶限流器",
        "用令牌桶算法按时间补充令牌，允许突发流量并限制平均速率。",
        ["rate-limiting", "classes", "simulation"],
        """
        class TokenBucket:
            def __init__(self, rate, capacity):
                self.rate = rate
                self.capacity = capacity
                self.tokens = float(capacity)
                self.last = 0.0

            def allow(self, now, cost=1):
                elapsed = max(0.0, now - self.last)
                self.tokens = min(
                    float(self.capacity),
                    self.tokens + elapsed * self.rate,
                )
                self.last = now
                if self.tokens >= cost:
                    self.tokens -= cost
                    return True
                return False

            def state(self):
                return f"tokens={self.tokens:.2f}/last={self.last:.1f}"

        bucket = TokenBucket(rate=2, capacity=3)
        requests = [
            (0.0, 1), (0.0, 1), (0.0, 1), (0.0, 1),
            (0.5, 1), (1.0, 1), (1.5, 2), (2.0, 1), (2.0, 1),
        ]
        for now, cost in requests:
            allowed = bucket.allow(now, cost)
            print(f"t={now:.1f} 消耗 {cost}: {allowed} ({bucket.state()})")
        print("说明: 容量 3 允许短时突发，2 个/秒的速率限制长期平均流量。")
        """,
    ),
    _ex(
        "lib-complex-046-bloom-filter",
        "布隆过滤器：快速判断可能存在",
        "用多个哈希函数设置位数组，实现高效但允许假阳性的集合成员判断。",
        ["hashing", "data-structures", "algorithms"],
        """
        from hashlib import sha256

        class BloomFilter:
            def __init__(self, size=128, hash_count=3):
                self.size = size
                self.hash_count = hash_count
                self.bits = [0] * size

            def positions(self, item):
                digest = sha256(item.encode("utf-8")).digest()
                for index in range(self.hash_count):
                    chunk = digest[index * 4:(index + 1) * 4]
                    yield int.from_bytes(chunk, "big") % self.size

            def add(self, item):
                for position in self.positions(item):
                    self.bits[position] = 1

            def contains(self, item):
                return all(
                    self.bits[position] == 1
                    for position in self.positions(item)
                )

            def fill_ratio(self):
                return sum(self.bits) / self.size

        bloom = BloomFilter()
        values = ["python", "browser", "library", "pyodide", "zzurvanaes"]
        for value in values:
            bloom.add(value)
        print("已加入:", values)
        print("检查 python:", bloom.contains("python"))
        print("检查 browser:", bloom.contains("browser"))
        print("检查 rust:", bloom.contains("rust"))
        print("检查 java:", bloom.contains("java"))
        print("位填充率:", f"{bloom.fill_ratio():.1%}")
        print("布隆过滤器可能误报，但不会漏报已加入的元素。")
        """,
    ),
    _ex(
        "lib-complex-047-consistent-hashing",
        "一致性哈希：虚拟节点环",
        "用虚拟节点构建哈希环，观察增加缓存节点后键的迁移情况。",
        ["hashing", "distributed", "algorithms"],
        """
        import bisect
        from hashlib import sha256

        class HashRing:
            def __init__(self, nodes, replicas=20):
                self.replicas = replicas
                self.positions = []
                self.owners = {}
                for node in nodes:
                    self.add(node)

            def add(self, node):
                for replica in range(self.replicas):
                    key = f"{node}#{replica}".encode("utf-8")
                    position = int(sha256(key).hexdigest()[:12], 16)
                    bisect.insort(self.positions, position)
                    self.owners[position] = node

            def remove(self, node):
                for replica in range(self.replicas):
                    key = f"{node}#{replica}".encode("utf-8")
                    position = int(sha256(key).hexdigest()[:12], 16)
                    if position in self.owners:
                        del self.owners[position]
                        index = bisect.bisect_left(self.positions, position)
                        if index < len(self.positions) and self.positions[index] == position:
                            self.positions.pop(index)

            def locate(self, key):
                position = int(
                    sha256(key.encode("utf-8")).hexdigest()[:12], 16
                )
                index = bisect.bisect_left(self.positions, position)
                if index == len(self.positions):
                    index = 0
                return self.owners[self.positions[index]]

        ring = HashRing(["cache-a", "cache-b", "cache-c"])
        keys = [f"user:{number}" for number in range(30)]
        before = {key: ring.locate(key) for key in keys}
        print("加入节点前分布:")
        for node in ["cache-a", "cache-b", "cache-c"]:
            print(node, sum(owner == node for owner in before.values()))

        ring.add("cache-d")
        after = {key: ring.locate(key) for key in keys}
        moved = sum(before[key] != after[key] for key in keys)
        print("加入 cache-d 后迁移键数:", moved)
        for node in ["cache-a", "cache-b", "cache-c", "cache-d"]:
            print(node, sum(owner == node for owner in after.values()))
        """,
    ),
    _ex(
        "lib-complex-048-aho-corasick",
        "Aho-Corasick：多模式匹配",
        "构建带失败指针的多模式自动机，在一次扫描中找出文本中的所有关键词。",
        ["strings", "search", "automata"],
        """
        from collections import deque

        def build(patterns):
            children = [{}]
            fail = [0]
            outputs = [[]]
            for word in patterns:
                node = 0
                for character in word:
                    if character not in children[node]:
                        children[node][character] = len(children)
                        children.append({})
                        fail.append(0)
                        outputs.append([])
                    node = children[node][character]
                outputs[node].append(word)

            queue = deque()
            for character, child in children[0].items():
                fail[child] = 0
                queue.append(child)

            while queue:
                node = queue.popleft()
                for character, child in children[node].items():
                    candidate = fail[node]
                    while candidate and character not in children[candidate]:
                        candidate = fail[candidate]
                    if (
                        character in children[candidate]
                        and children[candidate][character] != child
                    ):
                        fail[child] = children[candidate][character]
                    else:
                        fail[child] = 0
                    outputs[child].extend(outputs[fail[child]])
                    queue.append(child)
            return children, fail, outputs

        def search(text, children, fail, outputs):
            state = 0
            matches = []
            for index, character in enumerate(text):
                while state and character not in children[state]:
                    state = fail[state]
                state = children[state].get(character, 0)
                for word in outputs[state]:
                    matches.append((index - len(word) + 1, word))
            return matches

        patterns = ["he", "she", "his", "hers"]
        text = "ushers"
        children, fail, outputs = build(patterns)
        matches = search(text, children, fail, outputs)
        print("模式:", patterns)
        print("文本:", text)
        print("匹配:")
        for start, word in sorted(matches):
            print(f"- 位置 {start}: {word}")
        print("失败指针:", fail)
        """,
    ),
    _ex(
        "lib-complex-049-expression-optimizer",
        "表达式优化器：常量折叠与简化",
        "用 ast.NodeTransformer 折叠常量、删除乘 1 和加 0，再反解析为源码。",
        ["ast", "optimization", "compiler"],
        """
        import ast
        import operator

        OPERATIONS = {
            ast.Add: operator.add,
            ast.Sub: operator.sub,
            ast.Mult: operator.mul,
            ast.Div: operator.truediv,
            ast.Pow: operator.pow,
        }

        class Folder(ast.NodeTransformer):
            def visit_BinOp(self, node):
                node = self.generic_visit(node)
                if isinstance(node.left, ast.Constant) and isinstance(
                    node.right, ast.Constant
                ):
                    function = OPERATIONS.get(type(node.op))
                    if function is not None:
                        try:
                            return ast.Constant(
                                value=function(node.left.value, node.right.value)
                            )
                        except (ZeroDivisionError, TypeError, OverflowError):
                            return node

                if isinstance(node.op, ast.Add) and isinstance(
                    node.right, ast.Constant
                ) and node.right.value == 0:
                    return node.left
                if isinstance(node.op, ast.Add) and isinstance(
                    node.left, ast.Constant
                ) and node.left.value == 0:
                    return node.right
                if isinstance(node.op, ast.Mult) and isinstance(
                    node.right, ast.Constant
                ) and node.right.value == 1:
                    return node.left
                if isinstance(node.op, ast.Mult) and isinstance(
                    node.left, ast.Constant
                ) and node.left.value == 1:
                    return node.right
                if isinstance(node.op, ast.Mult) and (
                    isinstance(node.left, ast.Constant) and node.left.value == 0
                    or isinstance(node.right, ast.Constant) and node.right.value == 0
                ):
                    return ast.Constant(value=0)
                if isinstance(node.op, ast.Pow) and isinstance(
                    node.right, ast.Constant
                ) and node.right.value == 1:
                    return node.left
                return node

        expressions = [
            "2 + 3 * 4 + x * 1 + 0",
            "(x + 0) * (2 ** 3)",
            "x * (4 - 4) + 10 / 2",
        ]
        for source in expressions:
            tree = ast.parse(source, mode="eval")
            optimized = Folder().visit(tree)
            ast.fix_missing_locations(optimized)
            print("原表达式:", source)
            print("优化后:", ast.unparse(optimized))
        """,
    ),
    _ex(
        "lib-complex-050-etl-pipeline",
        "ETL 数据流水线：清洗、校验与汇总",
        "把原始记录经过提取、清洗、校验和加载四个阶段，统计有效数据和错误。",
        ["etl", "data", "validation"],
        """
        from collections import defaultdict

        raw_records = [
            {"id": " 1 ", "email": " ADA@Example.COM ", "age": "36", "country": "us"},
            {"id": "2", "email": "linus@example.org", "age": "54", "country": "fi"},
            {"id": "3", "email": "bad-email", "age": "28", "country": "cn"},
            {"id": "4", "email": "grace@example.com", "age": "17", "country": "us"},
            {"id": "x", "email": "bob@example.com", "age": "30", "country": "de"},
            {"id": "5", "email": "  ", "age": "40", "country": "cn"},
        ]

        def extract(records):
            return [dict(record) for record in records]

        def clean(record):
            return {
                "id": record.get("id", "").strip(),
                "email": record.get("email", "").strip().lower(),
                "age": record.get("age", "").strip(),
                "country": record.get("country", "").strip().lower(),
            }

        def transform(record):
            errors = []
            if not record["id"].isdigit():
                errors.append("id 不是数字")
            if "@" not in record["email"] or record["email"].startswith("@"):
                errors.append("邮箱格式错误")
            try:
                age = int(record["age"])
                if not 0 <= age <= 120:
                    errors.append("年龄超出范围")
            except ValueError:
                age = None
                errors.append("年龄不是整数")
            if not record["country"]:
                errors.append("国家为空")
            if errors:
                return None, errors
            return {
                "id": int(record["id"]),
                "email": record["email"],
                "age": age,
                "adult": age >= 18,
                "country": record["country"],
            }, []

        def load(records, errors):
            summary = defaultdict(lambda: {"count": 0, "adults": 0})
            for record in records:
                bucket = summary[record["country"]]
                bucket["count"] += 1
                bucket["adults"] += int(record["adult"])
            summary["__errors__"]["count"] = len(errors)
            return dict(summary)

        cleaned = [clean(record) for record in extract(raw_records)]
        good = []
        bad = []
        for record in cleaned:
            result, errors = transform(record)
            if result is None:
                bad.append({"record": record, "errors": errors})
            else:
                good.append(result)

        report = load(good, bad)
        print("有效记录:")
        for record in good:
            print(record)
        print("错误记录:")
        for item in bad:
            print(item)
        print("汇总:")
        for country in sorted(report):
            print(country, report[country])
        print("有效率:", f"{len(good) / len(raw_records):.1%}")
        """,
    ),
    # PART3_END
)
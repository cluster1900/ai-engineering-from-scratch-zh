# تماس با فنکشن و استفاده از ابزار

> LLM ها به طور ذاتی هیچ کاری نمی توانند انجام دهند. آنها متن تولید می کنند. این تمام توانایی های شما است. آنها نمی توانند آب و هوا را بررسی کنند. آنها نمی توانند پایگاه داده های اطلاعاتی را بررسی کنند. آنها نمی توانند کد های کاربری را اجرا کنند. آنها نمی توانند کدهای کاربری را بررسی کنند. آنها نمی توانند کدهای کاربری را بررسی کنند. آنها نمی توانند کدهای کاربری را بررسی کنند. آنها نمی توانند کدهای کاربری را بررسی کنند. آنها نمی توانند کدهای کاربری را بررسی کنند. آنها نمی توانند کدهای کاربری را بررسی کنند. آنها نمی توانند کدهای کاربری را بررسی کنند. آنها نمی توانند کدهای کاربری را بررسی کنند. آنها نمی توانند کدهای کاربری را بررسی کنند. آنها می توانند کدهای کاربری را انجام دهند.

**Type:** Build
**Languages:** Python
**Prerequisites:** Phase 11 Lesson 03 (Structured Outputs)
**Time:** ~75 minutes
**Related:**مرحله 11 · 14 (پروتوکول زمینه مدل)  当 یک ابزار 需要跨 میزبان 共享时,应从线上函数调用 升级为 MCP服务器。本课覆盖线上场景;MCP 覆盖协议 场景。

## هدف یادگیری
- 实现 یک تابع calling loop: define tool schemas、解析模型的 tool-call JSON、执行 functions,并返回结果
- طراحی با توضیحات واضح و طرح های ابزار پارامترهای تایپ شده، که باعث می شود مدل قابل استفاده باشد
-  ساختن یک حلقه عامل چند نوبت، از طریق تماس های چند بار تابع برای پاسخ به سوالات پیچیده
- 处理 function calling 边界情况:موازي ابزار تماس √ انتشار خطا و جلوگیری از حلقه های ابزار بیحد

## 问题
شما ساخت یک چتbot هستید. کاربران پرسند: هوا در توکیو چه حال است؟

模型回答:من به داده های هوا در زمان واقعی دسترسی ندارم، اما بر اساس فصل، توکیو احتمالاً حدود ۱۵ درجه سانتیگراد است...

این توهم در حال حاضر در حال حاضر است. مدل نمی داند که هوا چگونه است. هرگز نمی داند. هوا هر ساعت تغییر می کند.

پاسخ درست نیاز به تنظیم API OpenWeatherMap، دریافت در حال حاضر درجه حرارت، و بازگشت به واقعی عدد ارزشها. مدل نمی تواند تنظیم API ها.

این است که فنکشن Calling.模型输出结构化 JSON، توصیف کنید که با چه استدلال هایی باید 调用哪个函数.

بدون تماس وظيفه، LLM ها يک کتاب هستند.

## 概念
### عملکرد که می تواند به حلقه ای تبدیل شود

هر بار استفاده از ابزار 交互都遵循 همان چرخه 5 مرحله ای 

```mermaid
sequenceDiagram
    participant U as User
    participant A as Application
    participant M as Model
    participant T as Tool

    U->>A: "What's the weather in Tokyo?"
    A->>M: messages + tool definitions
    M->>A: tool_call: get_weather(city="Tokyo")
    A->>T: Execute get_weather("Tokyo")
    T->>A: {"temp": 18, "condition": "cloudy"}
    A->>M: tool_result + conversation
    M->>A: "It's 18C and cloudy in Tokyo."
    A->>U: Final response
```

مرحله 1: کاربر پیام ارسال می کند. مرحله 2: مدل پیام دریافت و همچنین تعریف ابزار.

مدل از هیچ کاری اجرا نمی کند. تنها تصمیم می گیرد که چه چیزی را اجرا کند و چه استدلال هایی را اجرا کند.

### تعاریف ابزار: قرارداد طرح JSON

هر ابزار توسط یک طرح JSON تعریف شده است، که به مدل می گوید این تابع چه کاری انجام دهد، چه استدلال هایی را دریافت کند و همچنین این استدلال ها باید نوعی باشند.

```json
{
  "type": "function",
  "function": {
    "name": "get_weather",
    "description": "Get current weather for a city. Returns temperature in Celsius and conditions.",
    "parameters": {
      "type": "object",
      "properties": {
        "city": {
          "type": "string",
          "description": "City name, e.g. 'Tokyo' or 'San Francisco'"
        },
        "units": {
          "type": "string",
          "enum": ["celsius", "fahrenheit"],
          "description": "Temperature units"
        }
      },
      "required": ["city"]
    }
  }
}
```

`description`مدل می خواند تا تصمیم بگیرد که چه وقت و چگونه از ابزار استفاده کند. شرح وضعیتی که برای یک شهر به دست می آید. درجه حرارت را در درجه سانتیگراد و شرایط برمی گرداند.

### مقایسه ارائه دهندگان

هر ارائه دهنده اصلی پشتیبانی از تماس های عملکردی دارد، اما سطح API متفاوت است.

| Provider | API Parameter | Tool Call Format | Parallel Calls | Forced Calling |
|----------|--------------|-----------------|---------------|----------------|
| OpenAI (GPT-5, o4) | `tools` | `tool_calls[].function` | Yes (multiple per turn) | `tool_choice="required"` |
| Anthropic (Claude 4.6/4.7) | `tools` | `content[].type="tool_use"` | Yes (multiple blocks) | `tool_choice={"type":"any"}` |
| Google (Gemini 3) | `function_declarations` | `functionCall` | Yes | `function_calling_config` |
| Open-weight (Llama 4, Qwen3, DeepSeek-V3) | Native `tools` on Llama 4; Hermes or ChatML on others | Mixed | Model-dependent | Prompt-based or `tool_choice` if supported |

تا سال 2026، سه ارائه دهنده بسته به شکل مشابهی دریافت کرده اند.`tools`شکل و شکل با OpenAI 匹配── هنوز هم انواع مختلفی از آن ها متفاوت است، از جمله قالب Hermes (NousResearch) ، رایج ترین شکل و سبک های زیرنویس های شخص ثالث است.

### انتخاب ابزار: اتوماتیک، مورد نیاز، خاص

شما میتوانید کنترل کنید که چگونه ابزارها را استفاده کنید.

**Auto**(默认):模型自行决定是调用工具 还是直接回答──什么是2+2?会直接回答──什么是天气?会调用工具──

**Required**: مدل باید حداقل یک ابزار را استفاده کند. وقتی می دانید که کاربر قصد نیاز به ابزار دارد، از آن استفاده کنید. این می تواند از استفاده از مدل جلوگیری کند تا از داده های واقعی و حدس های مستقیم استفاده نکند.

**Specific function**: مدل强制调用某特定函数`tool_choice={"type":"function", "function": {"name": "get_weather"}}`تضمین ابزار آب و هوا خواهد شد مورد استفاده قرار گیرد، هر چه سوال است.

### تماس با تابع موازی

GPT-4o و کلاود می توانند در یک نوبت در یک زمان مختلف از چندین تابع استفاده کنند.

```json
[
  {"name": "get_weather", "arguments": {"city": "Tokyo"}},
  {"name": "get_weather", "arguments": {"city": "New York"}}
]
```

شما کد را اجرا کنید (در حالت ایده آل، اجرا کنید) ، به دو نتیجه برگردید، سپس مدل یک پاسخ واحد را ترکیب کنید. این باعث می شود سفر های دو بار به یک بار کاهش یابد. برای هر سوال، به 5 تا 10 بار تماس با عوامل ابزار نیاز است. تماس های موازی می تواند تاخیر را 60 تا 80 درصد کاهش دهد.

### نسبت تولیدات ساختاری به تماس های عملکرد

درس 03  پوشش داده شده خروجیات ساختار یافته است.

**Structured outputs**: مدل اجباری با شکل خاص تولید داده ها.`{name, price, in_stock}`

**Function calling**: مدل اعلامیه انجام یک عمل قصد دارد.`get_weather(city="Tokyo")`، مدل در درخواست یک عمل است، نه تولید پاسخ نهایی.

وقتی نیاز به استخراج داده دارید، از خروجی های ساختاری استفاده کنید. وقتی نیاز به مدل ها و سیستم های خارجی دارید، از تماس های تابع استفاده کنید.

### امنیت: قوانین غیرقابل توافق

تماس عملکردی است که شما می توانید خطرناک ترین توانایی LLM را به شما بدهید.

**Rule 1: Never pass model-generated SQL directly to a database.**模型可能且确实会生成 DROP TABLE、UNION تزریق، یا بازگشت به هر سطر سوالها──始终参数化──始终验证──始终使用操作允许列──

**Rule 2: Allowlist functions.**模型 فقط می تواند از عملکردهای مشخص شده شما استفاده کند. هرگز یک ابزار عمومی را بسازید.

**Rule 3: Validate arguments.**مدل ممکن است به نام شهر وارد شود:`"; DROP TABLE users; --"` اجرا کردن در نظر گرفتن انواع انتظارات٬ دسته ها و فرمت ها 验证 هر استدلال

**Rule 4: Sanitize tool results.**اگر ابزار 返回 حساس داده ها ((API کلیدها、PII、اخطای داخلی) ، در حال ارسال آن به قبل از مدل 🏼

**Rule 5: Rate limit tool calls.**处于循环中的模型可能调调工具 数百次――设置最大值 (((每次对话 10-20次调用是合理的) ――打断无限循环――

### مدیریت خطا

ابزارها会失败──API会超时── پایگاه داده ها 会机── فایل ها وجود ندارد── مدل نیاز به دانستن ابزارها何时失败以及为什么失败──

به جای حذف استثناء ها، به عنوان نتایج ابزار ساختاری، اشتباهات را به ارمغان بیاورید:

```json
{
  "error": true,
  "message": "City 'Toky' not found. Did you mean 'Tokyo'?",
  "code": "CITY_NOT_FOUND"
}
```

模型读取这个结果,调整论点,并重试――模型 很擅长从结构化错误信息中自我纠正――它们不擅长从空反应或泛泛的有错误中恢复――

### MCP: نمونه پروتکل زمینه

MCP یک استاندارد باز برای قابلیت همکاری ابزار انسان است. این اجازه نمی دهد که هر برنامه ابزار خود را تعریف کند، بلکه یک پروتکل جهانی را ارائه می دهد: ابزار توسط سرورهای MCP ارائه می شود و توسط مشتریان MCP ارائه می شود.

یک سرور MCP می تواند به هر سرویس دهنده قابل اتصال باشد ابزارها را نشان دهد. سرور MCP بعد از رشد اجازه می دهد هر عامل سازگار با MCP دسترسی به پایگاه داده را بدست آورد.

MCP به عنوان یک تماس عملکردی، مانند HTTP به عنوان یک شبکه است.


```figure
mx-tool-call-loop
```

## ساختش
### 步骤 1: فهرست ابزار را تعریف کنید

构建 یک سجل، برای استفاده از تعریف ابزار ذخیره سازی  و پیاده سازی آن. هر ابزار دارای یک تعریف JSON Schema است.

```python
import ast
import json
import math
import time
import hashlib


TOOL_REGISTRY = {}


def register_tool(name, description, parameters, function):
    TOOL_REGISTRY[name] = {
        "definition": {
            "type": "function",
            "function": {
                "name": name,
                "description": description,
                "parameters": parameters,
            },
        },
        "function": function,
    }
```

### 步骤 2: پیاده سازی 5 ابزار

构建 یک ماشین حساب  جستجوی آب و هوا  شبیه ساز جستجو وب  فایل خوان و کد رانر

```python
def calculator(expression, precision=2):
    allowed = set("0123456789+-*/.() ")
    if not all(c in allowed for c in expression):
        return {"error": True, "message": f"Invalid characters in expression: {expression}"}
    try:
        result = eval(expression, {"__builtins__": {}}, {"math": math})
        return {"result": round(float(result), precision), "expression": expression}
    except Exception as e:
        return {"error": True, "message": str(e)}


WEATHER_DB = {
    "tokyo": {"temp_c": 18, "condition": "cloudy", "humidity": 72, "wind_kph": 14},
    "new york": {"temp_c": 22, "condition": "sunny", "humidity": 45, "wind_kph": 8},
    "london": {"temp_c": 12, "condition": "rainy", "humidity": 88, "wind_kph": 22},
    "san francisco": {"temp_c": 16, "condition": "foggy", "humidity": 80, "wind_kph": 18},
    "sydney": {"temp_c": 25, "condition": "sunny", "humidity": 55, "wind_kph": 10},
}


def get_weather(city, units="celsius"):
    key = city.lower().strip()
    if key not in WEATHER_DB:
        suggestions = [c for c in WEATHER_DB if c.startswith(key[:3])]
        return {
            "error": True,
            "message": f"City '{city}' not found.",
            "suggestions": suggestions,
            "code": "CITY_NOT_FOUND",
        }
    data = WEATHER_DB[key].copy()
    if units == "fahrenheit":
        data["temp_f"] = round(data["temp_c"] * 9 / 5 + 32, 1)
        del data["temp_c"]
    data["city"] = city
    return data


SEARCH_DB = {
    "python function calling": [
        {"title": "OpenAI Function Calling Guide", "url": "https://platform.openai.com/docs/guides/function-calling", "snippet": "Learn how to connect LLMs to external tools."},
        {"title": "Anthropic Tool Use", "url": "https://docs.anthropic.com/en/docs/tool-use", "snippet": "Claude can interact with external tools and APIs."},
    ],
    "MCP protocol": [
        {"title": "Model Context Protocol", "url": "https://modelcontextprotocol.io", "snippet": "An open standard for connecting AI models to data sources."},
    ],
    "weather API": [
        {"title": "OpenWeatherMap API", "url": "https://openweathermap.org/api", "snippet": "Free weather API with current, forecast, and historical data."},
    ],
}


def web_search(query, max_results=3):
    key = query.lower().strip()
    for db_key, results in SEARCH_DB.items():
        if db_key in key or key in db_key:
            return {"query": query, "results": results[:max_results], "total": len(results)}
    return {"query": query, "results": [], "total": 0}


FILE_SYSTEM = {
    "data/config.json": '{"model": "gpt-4o", "temperature": 0.7, "max_tokens": 4096}',
    "data/users.csv": "name,email,role\nAlice,alice@example.com,admin\nBob,bob@example.com,user",
    "README.md": "# My Project\nA tool-use agent built from scratch.",
}


def read_file(path):
    if ".." in path or path.startswith("/"):
        return {"error": True, "message": "Path traversal not allowed.", "code": "FORBIDDEN"}
    if path not in FILE_SYSTEM:
        available = list(FILE_SYSTEM.keys())
        return {"error": True, "message": f"File '{path}' not found.", "available_files": available, "code": "NOT_FOUND"}
    content = FILE_SYSTEM[path]
    return {"path": path, "content": content, "size_bytes": len(content), "lines": content.count("\n") + 1}


def run_code(code, language="python"):
    if language != "python":
        return {"error": True, "message": f"Language '{language}' not supported. Only 'python' is available."}
    try:
        tree = ast.parse(code)
    except SyntaxError as e:
        return {"error": True, "message": f"SyntaxError: {e}", "code": "SYNTAX_ERROR"}
    unsafe_names = {"exec", "eval", "compile", "__import__", "open", "globals", "locals", "vars", "getattr", "setattr", "delattr"}
    for node in ast.walk(tree):
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            return {"error": True, "message": "Forbidden operation: import is not allowed", "code": "SECURITY_VIOLATION"}
        if isinstance(node, ast.Attribute) and node.attr.startswith("__") and node.attr.endswith("__"):
            return {"error": True, "message": "Forbidden operation: dunder attribute access is not allowed", "code": "SECURITY_VIOLATION"}
        if isinstance(node, ast.Name) and node.id in unsafe_names:
            return {"error": True, "message": f"Forbidden operation: {node.id} is not allowed", "code": "SECURITY_VIOLATION"}
    try:
        local_vars = {}
        exec(code, {"__builtins__": {"print": print, "range": range, "len": len, "str": str, "int": int, "float": float, "list": list, "dict": dict, "sum": sum, "min": min, "max": max, "abs": abs, "round": round, "sorted": sorted, "enumerate": enumerate, "zip": zip, "map": map, "filter": filter, "math": math}}, local_vars)
        result = local_vars.get("result", None)
        return {"success": True, "result": result, "variables": {k: str(v) for k, v in local_vars.items() if not k.startswith("_")}}
    except Exception as e:
        return {"error": True, "message": f"{type(e).__name__}: {e}"}
```

                                                                                                                                                                                                                                                              `import`语句、دندر 属性访问 即通往真实解释器的`__class__`و`__globals__`链) و نام ساخت غیر امن است. حتی اگر چنین باشد، باید آن را به عنوان یک ابزار آموزشی استفاده شود، نه مرز امنیت واقعی. هر فرآیند در داخل نگهبان با کد که در آن کار می کند به اشتراک گذاشته می شود یک توضیح دهنده، کاربر عادی هنوز هم می تواند اشیاء قابل دسترس را پیدا کند. سیستم تولید در یک فرآیند مستقل یا ظرف به کد غیر قابل اعتماد کار می کند.

### 步骤 3: ثبت تمام ابزارها

```python
def register_all_tools():
    register_tool(
        "calculator", "Evaluate a mathematical expression. Supports +, -, *, /, parentheses, and decimals. Returns the numeric result.",
        {"type": "object", "properties": {"expression": {"type": "string", "description": "Math expression, e.g. '(10 + 5) * 3'"}, "precision": {"type": "integer", "description": "Decimal places in result", "default": 2}}, "required": ["expression"]},
        calculator,
    )
    register_tool(
        "get_weather", "Get current weather for a city. Returns temperature, condition, humidity, and wind speed.",
        {"type": "object", "properties": {"city": {"type": "string", "description": "City name, e.g. 'Tokyo' or 'San Francisco'"}, "units": {"type": "string", "enum": ["celsius", "fahrenheit"], "description": "Temperature units, defaults to celsius"}}, "required": ["city"]},
        get_weather,
    )
    register_tool(
        "web_search", "Search the web for information. Returns a list of results with title, URL, and snippet.",
        {"type": "object", "properties": {"query": {"type": "string", "description": "Search query"}, "max_results": {"type": "integer", "description": "Maximum results to return", "default": 3}}, "required": ["query"]},
        web_search,
    )
    register_tool(
        "read_file", "Read the contents of a file. Returns the file content, size, and line count.",
        {"type": "object", "properties": {"path": {"type": "string", "description": "Relative file path, e.g. 'data/config.json'"}}, "required": ["path"]},
        read_file,
    )
    register_tool(
        "run_code", "Run a small Python snippet behind a static-analysis guard and a restricted interpreter. This is a teaching filter, not real isolation. Set a 'result' variable to return output.",
        {"type": "object", "properties": {"code": {"type": "string", "description": "Python code to execute"}, "language": {"type": "string", "enum": ["python"], "description": "Programming language"}}, "required": ["code"]},
        run_code,
    )
```

### 步骤 4: ایجاد تابع Calling Loop

این موتور اصلی است. این مدل شبیه به تصمیم می گیرد که چه ابزار را استفاده کند، و این ابزار را اجرا کند.

```python
def simulate_model_decision(user_message, tools, conversation_history):
    msg = user_message.lower()

    if any(word in msg for word in ["weather", "temperature", "forecast"]):
        cities = []
        for city in WEATHER_DB:
            if city in msg:
                cities.append(city)
        if not cities:
            for word in msg.split():
                if word.capitalize() in [c.title() for c in WEATHER_DB]:
                    cities.append(word)
        if not cities:
            cities = ["tokyo"]
        calls = []
        for city in cities:
            calls.append({"name": "get_weather", "arguments": {"city": city.title()}})
        return calls

    if any(word in msg for word in ["calculate", "compute", "math", "what is", "how much"]):
        for token in msg.split():
            if any(c in token for c in "+-*/"):
                return [{"name": "calculator", "arguments": {"expression": token}}]
        if "+" in msg or "-" in msg or "*" in msg or "/" in msg:
            expr = "".join(c for c in msg if c in "0123456789+-*/.() ")
            if expr.strip():
                return [{"name": "calculator", "arguments": {"expression": expr.strip()}}]
        return [{"name": "calculator", "arguments": {"expression": "0"}}]

    if any(word in msg for word in ["search", "find", "look up", "google"]):
        query = msg.replace("search for", "").replace("look up", "").replace("find", "").strip()
        return [{"name": "web_search", "arguments": {"query": query}}]

    if any(word in msg for word in ["read", "file", "open", "cat", "show"]):
        for path in FILE_SYSTEM:
            if path.split("/")[-1].split(".")[0] in msg:
                return [{"name": "read_file", "arguments": {"path": path}}]
        return [{"name": "read_file", "arguments": {"path": "README.md"}}]

    if any(word in msg for word in ["run", "execute", "code", "python"]):
        return [{"name": "run_code", "arguments": {"code": "result = 'Hello from the sandbox!'", "language": "python"}}]

    return []


def execute_tool_call(tool_call):
    name = tool_call["name"]
    args = tool_call["arguments"]

    if name not in TOOL_REGISTRY:
        return {"error": True, "message": f"Unknown tool: {name}", "code": "UNKNOWN_TOOL"}

    tool = TOOL_REGISTRY[name]
    func = tool["function"]
    start = time.time()

    try:
        result = func(**args)
    except TypeError as e:
        result = {"error": True, "message": f"Invalid arguments: {e}"}

    elapsed_ms = round((time.time() - start) * 1000, 2)
    return {"tool": name, "result": result, "execution_time_ms": elapsed_ms}


def run_function_calling_loop(user_message, max_iterations=5):
    conversation = [{"role": "user", "content": user_message}]
    tool_definitions = [t["definition"] for t in TOOL_REGISTRY.values()]
    all_tool_results = []

    for iteration in range(max_iterations):
        tool_calls = simulate_model_decision(user_message, tool_definitions, conversation)

        if not tool_calls:
            break

        results = []
        for call in tool_calls:
            result = execute_tool_call(call)
            results.append(result)

        conversation.append({"role": "assistant", "content": None, "tool_calls": tool_calls})

        for result in results:
            conversation.append({"role": "tool", "content": json.dumps(result["result"]), "tool_name": result["tool"]})

        all_tool_results.extend(results)
        break

    return {"conversation": conversation, "tool_results": all_tool_results, "iterations": iteration + 1 if tool_calls else 0}
```

### 步骤 5: اعتبار استدلال

构建一个验证器,在执行前根据 JSON Schema 检查工具调用参数。

```python
def validate_tool_arguments(tool_name, arguments):
    if tool_name not in TOOL_REGISTRY:
        return [f"Unknown tool: {tool_name}"]

    schema = TOOL_REGISTRY[tool_name]["definition"]["function"]["parameters"]
    errors = []

    if not isinstance(arguments, dict):
        return [f"Arguments must be an object, got {type(arguments).__name__}"]

    for required_field in schema.get("required", []):
        if required_field not in arguments:
            errors.append(f"Missing required argument: {required_field}")

    properties = schema.get("properties", {})
    for arg_name, arg_value in arguments.items():
        if arg_name not in properties:
            errors.append(f"Unknown argument: {arg_name}")
            continue

        prop_schema = properties[arg_name]
        expected_type = prop_schema.get("type")

        type_checks = {"string": str, "integer": int, "number": (int, float), "boolean": bool, "array": list, "object": dict}
        if expected_type in type_checks:
            if not isinstance(arg_value, type_checks[expected_type]):
                errors.append(f"Argument '{arg_name}': expected {expected_type}, got {type(arg_value).__name__}")

        if "enum" in prop_schema and arg_value not in prop_schema["enum"]:
            errors.append(f"Argument '{arg_name}': '{arg_value}' not in {prop_schema['enum']}")

    return errors
```

### مرحله 6: Demo رو اجرا کن

```python
def run_demo():
    register_all_tools()

    print("=" * 60)
    print("  Function Calling & Tool Use Demo")
    print("=" * 60)

    print("\n--- Registered Tools ---")
    for name, tool in TOOL_REGISTRY.items():
        desc = tool["definition"]["function"]["description"][:60]
        params = list(tool["definition"]["function"]["parameters"].get("properties", {}).keys())
        print(f"  {name}: {desc}...")
        print(f"    params: {params}")

    print(f"\n--- Argument Validation ---")
    validation_tests = [
        ("get_weather", {"city": "Tokyo"}, "Valid call"),
        ("get_weather", {}, "Missing required arg"),
        ("get_weather", {"city": "Tokyo", "units": "kelvin"}, "Invalid enum value"),
        ("calculator", {"expression": 123}, "Wrong type (int for string)"),
        ("unknown_tool", {"x": 1}, "Unknown tool"),
    ]
    for tool_name, args, label in validation_tests:
        errors = validate_tool_arguments(tool_name, args)
        status = "VALID" if not errors else f"ERRORS: {errors}"
        print(f"  {label}: {status}")

    print(f"\n--- Tool Execution ---")
    direct_tests = [
        {"name": "calculator", "arguments": {"expression": "(10 + 5) * 3 / 2"}},
        {"name": "get_weather", "arguments": {"city": "Tokyo"}},
        {"name": "get_weather", "arguments": {"city": "Mars"}},
        {"name": "web_search", "arguments": {"query": "python function calling"}},
        {"name": "read_file", "arguments": {"path": "data/config.json"}},
        {"name": "read_file", "arguments": {"path": "../etc/passwd"}},
        {"name": "run_code", "arguments": {"code": "result = sum(range(1, 101))"}},
        {"name": "run_code", "arguments": {"code": "import os; os.system('rm -rf /')"}},
    ]
    for call in direct_tests:
        result = execute_tool_call(call)
        print(f"\n  {call['name']}({json.dumps(call['arguments'])})")
        print(f"    -> {json.dumps(result['result'], indent=None)[:100]}")
        print(f"    time: {result['execution_time_ms']}ms")

    print(f"\n--- Full Function Calling Loop ---")
    test_queries = [
        "What's the weather in Tokyo?",
        "Calculate (100 + 250) * 0.15",
        "Search for MCP protocol",
        "Read the config file",
        "Run some Python code",
        "Tell me a joke",
    ]
    for query in test_queries:
        print(f"\n  User: {query}")
        result = run_function_calling_loop(query)
        if result["tool_results"]:
            for tr in result["tool_results"]:
                print(f"    Tool: {tr['tool']} ({tr['execution_time_ms']}ms)")
                print(f"    Result: {json.dumps(tr['result'], indent=None)[:90]}")
        else:
            print(f"    [No tool called -- direct response]")
        print(f"    Iterations: {result['iterations']}")

    print(f"\n--- Parallel Tool Calls ---")
    multi_city_query = "What's the weather in tokyo and london?"
    print(f"  User: {multi_city_query}")
    result = run_function_calling_loop(multi_city_query)
    print(f"  Tool calls made: {len(result['tool_results'])}")
    for tr in result["tool_results"]:
        city = tr["result"].get("city", "unknown")
        temp = tr["result"].get("temp_c", "N/A")
        print(f"    {city}: {temp}C, {tr['result'].get('condition', 'N/A')}")

    print(f"\n--- Security Checks ---")
    security_tests = [
        ("read_file", {"path": "../../etc/passwd"}),
        ("run_code", {"code": "import subprocess; subprocess.run(['ls'])"}),
        ("calculator", {"expression": "__import__('os').system('ls')"}),
    ]
    for tool_name, args in security_tests:
        result = execute_tool_call({"name": tool_name, "arguments": args})
        blocked = result["result"].get("error", False)
        print(f"  {tool_name}({list(args.values())[0][:40]}): {'BLOCKED' if blocked else 'ALLOWED'}")
```

## استفاده کن
### تماس با تابع OpenAI

```python
# from openai import OpenAI
#
# client = OpenAI()
#
# tools = [{
#     "type": "function",
#     "function": {
#         "name": "get_weather",
#         "description": "Get current weather for a city",
#         "parameters": {
#             "type": "object",
#             "properties": {
#                 "city": {"type": "string"},
#                 "units": {"type": "string", "enum": ["celsius", "fahrenheit"]}
#             },
#             "required": ["city"]
#         }
#     }
# }]
#
# response = client.chat.completions.create(
#     model="gpt-4o",
#     messages=[{"role": "user", "content": "Weather in Tokyo?"}],
#     tools=tools,
#     tool_choice="auto",
# )
#
# tool_call = response.choices[0].message.tool_calls[0]
# args = json.loads(tool_call.function.arguments)
# result = get_weather(**args)
#
# final = client.chat.completions.create(
#     model="gpt-4o",
#     messages=[
#         {"role": "user", "content": "Weather in Tokyo?"},
#         response.choices[0].message,
#         {"role": "tool", "tool_call_id": tool_call.id, "content": json.dumps(result)},
#     ],
# )
# print(final.choices[0].message.content)
```

OpenAI تماس های ابزار را به شما باز می کند`response.choices[0].message.tool_calls`✿ هر تماس يه تماس داشته باشه`id`، شما در پاسخ به نتایج باید آن را شامل کنید. مدل با استفاده از این ID نتایج را با تماس ها مطابقت خواهد داد. GPT-4o می تواند در پاسخ واحد به تماس های متعدد ابزار پاسخ دهد، نیاز به عبور و اجرای همه تماس ها دارد.

### استفاده از ابزار انسان

```python
# import anthropic
#
# client = anthropic.Anthropic()
#
# response = client.messages.create(
#     model="claude-sonnet-5",
#     max_tokens=1024,
#     tools=[{
#         "name": "get_weather",
#         "description": "Get current weather for a city",
#         "input_schema": {
#             "type": "object",
#             "properties": {
#                 "city": {"type": "string"},
#                 "units": {"type": "string", "enum": ["celsius", "fahrenheit"]}
#             },
#             "required": ["city"]
#         }
#     }],
#     messages=[{"role": "user", "content": "Weather in Tokyo?"}],
# )
#
# tool_block = next(b for b in response.content if b.type == "tool_use")
# result = get_weather(**tool_block.input)
#
# final = client.messages.create(
#     model="claude-sonnet-5",
#     max_tokens=1024,
#     tools=[...],
#     messages=[
#         {"role": "user", "content": "Weather in Tokyo?"},
#         {"role": "assistant", "content": response.content},
#         {"role": "user", "content": [{"type": "tool_result", "tool_use_id": tool_block.id, "content": json.dumps(result)}]},
#     ],
# )
```

انتروپيك به ابزار تماس ها را بازگردانده`type: "tool_use"`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             `type: "tool_result"`█████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████████`input_schema`定义 پارامترهای ابزار، و OpenAI استفاده `parameters`

### ادغام MCP

```python
# MCP servers expose tools over a standardized protocol.
# Any MCP-compatible client can discover and call these tools.
#
# Example: connecting to a Postgres MCP server
#
# from mcp import ClientSession, StdioServerParameters
# from mcp.client.stdio import stdio_client
#
# server_params = StdioServerParameters(
#     command="npx",
#     args=["-y", "@modelcontextprotocol/server-postgres", "postgresql://localhost/mydb"],
# )
#
# async with stdio_client(server_params) as (read, write):
#     async with ClientSession(read, write) as session:
#         await session.initialize()
#         tools = await session.list_tools()
#         result = await session.call_tool("query", {"sql": "SELECT count(*) FROM users"})
```

MCP خواهد ابزار پیاده سازی و استفاده از ابزار 解──Postgres سرور 了解 SQL──GitHub سرور 了解 API──你的代理 只是发现并调用工具,它不需要每一个集成 编写供应商特定代码──

## تحویلش بده
本课会产出 `outputs/prompt-tool-designer.md`، این یک قالب پرامپت قابل استفاده برای طراحی تعریف ابزار است. به آن یک توصیف در مورد آنچه شما می خواهید ابزار انجام دهد، آن را به تولید کامل JSON Schema تعریف، از جمله توضیحات، انواع و محدودیت ها.

دوباره مياد بيرون`outputs/skill-function-calling-patterns.md`، این یک چارچوب تصمیم گیری برای انجام تماس عملکرد در تولید است، که شامل طراحی ابزار، مدیریت خطاها، امنیت و الگوهای خاص ارائه دهنده می شود.

## تمرین
1. **Add a 6th tool: database query.**实现 یک ابزار شبیه سازی SQL، استفاده از جدول حافظه. 接收表名 和过条件(不是 خام SQL) 验证表名 位于允许列中,并且过操作员 仅限于 `=``>``<``>=``<=`△将匹配行 作为 JSON 返回──

2. **Implement retry with error feedback.**وقتی که call tool 失败时(مثلاً شهر پیدا نشده) ، پیام خطا را 回 مدل تصمیم گیری تابع،并让它修正 استدلالها──记录每次调用 需要多少次重复尝试──为每次调用工具 设置最多3次重复尝试──

3. **Build a multi-step agent.**某些 queries 需要串联工具调用: بخوانید فایل پیکربندی و به من بگویید که کدام مدل پیکربندی شده است، سپس در وب برای قیمت گذاری آن مدل جستجو کنید. 实现一个循环,持续运行直到模型决定不再需要工具,并把累积结果传进每个决策步――限制为10次回复,以防止无限循环──

4. **Measure tool selection accuracy.**创建 30 带有预期工具名称的测试查询──在全部30 查询 上运行你的决策功能,并衡量它选择正确工具的比例──识别哪些查询最容易导致工具之间的混──

5. **Implement tool call caching.**اگر یک ابزار مشابه در 60 ثانیه با همان استدلال مورد استفاده قرار گیرد، نتیجه ذخیره شده را به جای تکرار تکرار می دهد.`(tool_name, frozenset(args.items()))`برای کلید واژه ها. 量含有20 سوال.

## 关键术语
| Term | What people say | What it actually means |
|------|----------------|----------------------|
| Function calling | “Tool use” | 模型输出结构化 JSON，描述要用特定 arguments 调用的 function，由你的代码执行，而不是模型执行 |
| Tool definition | “Function schema” | 一个 JSON Schema object，描述 tool 的 name、purpose、parameters 和 types，模型读取它来决定何时以及如何使用该 tool |
| Tool choice | “Calling mode” | 控制模型必须调用 tool（required）、可以调用 tool（auto），还是必须调用特定 tool（named） |
| Parallel calling | “Multi-tool” | 模型在单个 turn 中输出多个 tool calls，从而减少 round trips，GPT-4o 和 Claude 都支持这一点 |
| Tool result | “Function output” | 执行 tool 后得到的 return value，作为 message 发回模型，使它能在 response 中使用真实数据 |
| Argument validation | “Input checking” | 在执行 tool 前，验证模型生成的 arguments 是否匹配预期 types、ranges 和 constraints |
| MCP | “Tool protocol” | Model Context Protocol，即 Anthropic 的 open standard，用于通过 servers 暴露 tools，让任何兼容 client 都能发现并调用 |
| Agent loop | “ReAct loop” | model-decides-tool、code-executes-tool、result-feeds-back 的迭代循环，直到模型拥有足够信息作出回答 |
| Tool poisoning | “Prompt injection via tools” | 一种攻击，其中 tool results 包含会操纵模型行为的 instructions，因此要 sanitize 所有 tool outputs |
| Rate limiting | “Call budget” | 设置每个 conversation 中 tool calls 的最大数量，以防止 infinite loops 和失控的 API costs |

## 延伸阅读
- [OpenAI Function Calling Guide](https://platform.openai.com/docs/guides/function-calling) استفاده از GPT-4o  استفاده از ابزار را انجام دهید  اختیار استفاده از ابزار، شامل تماس های موازی ٬ تماس های اجباری و استدلال های ساختاری
- [Anthropic Tool Use Guide](https://docs.anthropic.com/en/docs/tool-use) استفاده از ابزار کلود 实现، شامل input_schema、multi-tool پاسخ ها و پیکربندی tool_choice
- [Model Context Protocol Specification](https://modelcontextprotocol.io) 跨 AI برنامه های  跨 AI برنامه های   跨 AI برنامه های                                                                                                                                                                                                                                                    
- [Schick et al., 2023 — “Toolformer: Language Models Can Teach Themselves to Use Tools”](https://arxiv.org/abs/2302.04761)  درباره آموزش LLM تصمیم گیری در زمان و چگونه استفاده از ابزار خارجی
- [Patil et al., 2023 — “Gorilla: Large Language Model Connected with Massive APIs”](https://arxiv.org/abs/2305.15334)                                                                                                                                                                                                                                                              
- [Berkeley Function Calling Leaderboard](https://gorilla.cs.berkeley.edu/leaderboard.html) 实时基准,对比 GPT-4o、Claude、Gemini 和开放型号的函数调用精度
- [Yao et al., “ReAct: Synergizing Reasoning and Acting in Language Models” (ICLR 2023)](https://arxiv.org/abs/2210.03629) حلقه فکر عمل مشاهده، این هر زمان که ابزار تماس خارج از سطح حلقه عامل است؛ در پایان این کلاس، درست در مرحله 14  بعدی ادامه است.
- [Anthropic — Building effective agents (Dec 2024)](https://www.anthropic.com/research/building-effective-agents) از یک ابزار استفاده اولیه 构建出来的五种可组合模式 ((سرعتی زنجیره سازی, مسیریابی, موازی سازی,کارگران اورکستراتور, ارزیابی کننده- بهینه ساز)

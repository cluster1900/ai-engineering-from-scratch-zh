# 结构化输出:JSON、Schema Validation、Crestricted Decoding

> شما LLM  بازگشت است字符串. شما درخواست نیاز به JSON. این افت منجر به سقوط سیستم تولید, از هر مدل تصورات وجود دارد. ساختاری در حال تولید است که یک پل بین زبان طبیعی و داده های طبقه بندی شده است.

**类型：**ساخت
**语言：**پیتون
**先修要求：**مرحله 10، درس 01-05 (LLM از ابتدا)
**时间：**حدود 90 دقیقه
**相关内容：**مرحله 5 · 20 (خروجی های ساختاری و رمزگذاری محدود) 涵盖 رمزگشایی 层面的理论(FSM/CFG پردازنده های منطق、Outlines、XGrammar)`response_format`、استفاده از ابزار انسان (استادان)  اگر می خواهید بفهمید که تحت API چه اتفاقی افتاده است، لطفاً ابتدا مرحله 5 را بخوانید

## هدف یادگیری

- استفاده از OpenAI و API آنترپیک 参数 برای تحقق JSON-mode و schema-restricted output
- 构建 یک لایه تایید Pydantic, برای رد اشکال اشتباه LLM محصولات,并通过错反进行重试
- توضیح رمزگذاری محدود  چگونه در سطح توکن 强制生成有效 JSON,而无需后处理
-  طراحی استقرار از کشش پرامپ، خواهد شد غیر ساختار متن قابل اعتماد به عنوان ساختار داده های طبقه بندی

## 问题

شما از LLM پرسید: از این متن در این بخش از محصول نام، قیمت و حالت موجودی استخراج کنید.

```
The product is the Sony WH-1000XM5 headphones, which cost $348.00 and are currently in stock.
```

این یک پاسخ کاملا درست است. برای برنامه شما، کاملاً غیرقابل استفاده است.`{"product": "Sony WH-1000XM5", "price": 348.00, "in_stock": true}`✿ شما به یک شی JSON با کلید خاص٬ نوع خاص و مقدار محدودی نیاز دارید٬ شما به یک جمله نیاز ندارید٬

朴素解法:在快速里加上响应在 JSON──这在90%的情况下有效──另外10%的情况下,模型将 JSON 包在标记码围内,或者加上类似这里是 JSON:的前言,或者因为提前关闭括号而生成语法无效的 JSON──你的 JSON解析器 崩──你的管线中断──加上试/除你和再试──重试有时会产生不同的数据──现在你在解析循环问题上又有一个一致性问题──

این یک مشکل مهندسی سریع نیست. این یک مشکل رمزگذاری است. مدل از چپ به راست تولید نماد می کند. در هر موقعیت، از میان 100،000 گزینه در میان لغات ممکن ترین نماد بعدی را انتخاب می کند. در هر موقعیت مشخصی، اکثر گزینه ها JSON بی اثر تولید می کنند. اگر مدل به طور کامل خارج شود.`{"price":`,下一个标记 必须是数字、引号(برای استفاده از رشته)`null``true``false`یا منفی号―― هر محتوای دیگری بدون اثر JSON تولید می شود٬ بدون محدودیت، مدل ممکن است یک کلمه انگلیسی کاملا منطقی را انتخاب کند٬ اما در زبانشناسی اشتباه فاجعه بار است٬

## 概念

###  ساختار یافته تولید و تولید

کنترل ساختاری خروجی دارای چهار طبقه است، هر طبقه قابل اعتماد تر از درجه اول است.

```mermaid
graph LR
    subgraph Spectrum["Structured Output Spectrum"]
        direction LR
        A["Prompt-based\n'Return JSON'\n~90% valid"] --> B["JSON Mode\nGuaranteed valid JSON\nNo schema guarantee"]
        B --> C["Schema Mode\nJSON + matches schema\nGuaranteed compliance"]
        C --> D["Constrained Decoding\nToken-level enforcement\n100% compliance"]
    end

    style A fill:#1a1a2e,stroke:#ff6b6b,color:#fff
    style B fill:#1a1a2e,stroke:#ffa500,color:#fff
    style C fill:#1a1a2e,stroke:#51cf66,color:#fff
    style D fill:#1a1a2e,stroke:#0f3460,color:#fff
```

**基于 Prompt**( پاسخ در JSON معتبر):没有强制约束──模型通常会遵守,但有时不会──可靠性:约90%──失败模式:markdown fences、前言文本、截断输出、结构错误──

**JSON mode**:API تضمین输出有效 JSON。OpenAI `response_format: { type: "json_object" }`به صورت مثال، این مدل را فعال کنید. اما این به طور کامل با برنامه مورد نظر شما مطابقت ندارد. ممکن است کلید اضافی، نوع خطا، بخش گمشده باشد.

**Schema mode**:API  دریافت یک طرح JSON،并保证输出与匹配──تا سال 2026، تمام ارائه دهندگان اصلی از این موضوع حمایت می کنند:OpenAI `response_format: { type: "json_schema", json_schema: {...} }`(همچ اين هم قابل قبوله)`tool_choice="required"`)、استفاده از ابزار انسان ها 配合 `input_schema`، و همداراز دوقلوها`response_schema`+ `response_mime_type: "application/json"`◊输遇包含你指定的精确键、类型和约束──

**Constrained decoding**: در هر نقطه از توکن در فرآیند تولید، دیکوتر تمام مواردی را که منجر به تولید غیرفعال توکن می شود، بازمی کند. اگر طرح یک عدد را تقاضا کند و مدل یک حرف را تولید کند، احتمال تولید این توکن به طور صفر تعیین می شود. این مدل فقط می تواند به سمت تولید موثر تولید شود. این مکانیسم ساختاری اوپن آی و طرح های هدایت و غیره در سطح پایین واقع اجرا می شود.

### JSON Schema:契约语言

JSON Schema است که شما برای گفتن مدل (یا لایه اعتبار) باید از طریق چه شکل باشد. همه سیستم های ساختاری اصلی از آن استفاده می کنند.

```json
{
  "type": "object",
  "properties": {
    "product": { "type": "string" },
    "price": { "type": "number", "minimum": 0 },
    "in_stock": { "type": "boolean" },
    "categories": {
      "type": "array",
      "items": { "type": "string" }
    }
  },
  "required": ["product", "price", "in_stock"]
}
```

این طرح نشان می دهد: output باید یک شی باشد، شامل رشته  نوع `product`、عددی غیر منفی 类型 `price`、بولی 类型 `in_stock`, و یک رشته انتخاب شده عدد`categories`هر محصولی که با هم مطابقت نداشته باشد رد می شود.

طرح ها می توانند مشکلاتی را حل کنند:嵌套 اشیاء٬ حاوی صفات٬ عناصر طبقه بندی شده٬ enums٬将 string 约束到特定取值)٬ الگوی تطابق٬ برای رشته ها استفاده کنید regex) ، و همچنین ترکیب کنندگان٬ برای استفاده از多态输出 oneOf、anyOf、allOf)٬

### پیدانتیک 模式

در پایتون، شما نمی توانید یک طرح JSON را به دست بنویسید. شما یک مدل پایدانتک را تعریف می کنید، که برای شما یک طرح تولید می کند.

```python
from pydantic import BaseModel

class Product(BaseModel):
    product: str
    price: float
    in_stock: bool
    categories: list[str] = []
```

این می تواند به طور مستقیم با مدل های Pydantic:传入 مدل کلاس، بازگشت به یک نمونه از تجربه آزمایش تولید شود. اگر LLM محصول مطابقت ندارد، مربی می تواند به طور خودکار دوباره امتحان شود.

### تماس با تابع / استفاده از ابزار

این یک نوع دیگر از رابط از همان سوال است. شما نمی توانید یک مدل را به طور مستقیم تولید JSON، بلکه تعریف کنید با استفاده از ابزارها

```mermaid
graph TD
    subgraph ToolUse["Tool Use Flow"]
        U["User: Extract product info\nfrom this review text"] --> M["Model processes input"]
        M --> TC["Tool Call:\nextract_product(\n  product='Sony WH-1000XM5',\n  price=348.00,\n  in_stock=true\n)"]
        TC --> V["Validate against\nfunction schema"]
        V --> R["Structured Result:\n{product, price, in_stock}"]
    end

    style U fill:#1a1a2e,stroke:#0f3460,color:#fff
    style TC fill:#1a1a2e,stroke:#e94560,color:#fff
    style V fill:#1a1a2e,stroke:#ffa500,color:#fff
    style R fill:#1a1a2e,stroke:#51cf66,color:#fff
```

وقتی مدل نیاز به انتخاب کردن کدام تابع را دارد، نه فقط از پر کردن پارامتر، استفاده از ابزار بیشتر مناسب است. اگر 10 نوع طرح های مختلف استخراج دارید، و مدل باید بر اساس نوع صحیح انتخاب شود، استفاده از ابزار به شما همزمان انتخاب طرح و خروجی ساختاری می دهد.

### 常见失败模式

حتی اگر اجرای طرح وجود داشته باشد، تولید ساختاری هنوز هم ممکن است به روش های کوچک شکست بخورند.

**幻觉值**:output schema,but contains the data of the build. در متن نوشته شده است که 348 دلار است.`{"price": 299.99}` تایید طرح 捕捉不到这一点类型正确,但值错误──

**Enum 混淆**تو را به عنوان یک بند بند`["in_stock", "out_of_stock", "preorder"]` مدل صادرات`"available"`语义正确,但不允许集合中──优秀的限制解码可以避免这一点──基于快速的方法不能──

**嵌套 object 深度**: طرح های عمیق嵌套 (۴ طبقه یا بیشتر) ایجاد می کند اشتباهات بیشتر. هر لایه嵌套 ها هستند که ممکن است محل ساختار را فراموش کنند.

**Array 长度**: مدل ممکن است در آرایه تولید بیش از حد یا بیش از حد موارد کمی باشد.`minItems`و`maxItems`اما همه ارائه دهندگان در سطح رمزگذاری آنها را اجباری اجرا نمی کنند.

**可选字段省略**: مدل ها از آن ها که از لحاظ فنی قابل انتخاب هستند، استفاده می کنند، اما برای مثال های شما از نظر معنایی بخش های مهمی هستند. حتی اگر داده ها گاهی از دست رفته باشند، باید آنها را در طرح ها برای تولید آشکار مدل های اجباری مورد نیاز قرار دهند.`null`


```figure
mx-schema-funnel
```

## ساختش

### 步骤 1: تایید کننده طرح JSON

از صفر ساخت یک اعتبار دهنده، برای بررسی اینکه آیا شیء پایتون با JSON Schema مطابقت دارد استفاده می شود.

```python
import json

def validate_schema(data, schema):
    errors = []
    _validate(data, schema, "", errors)
    return errors

def _validate(data, schema, path, errors):
    schema_type = schema.get("type")

    if schema_type == "object":
        if not isinstance(data, dict):
            errors.append(f"{path}: expected object, got {type(data).__name__}")
            return
        for key in schema.get("required", []):
            if key not in data:
                errors.append(f"{path}.{key}: required field missing")
        properties = schema.get("properties", {})
        for key, value in data.items():
            if key in properties:
                _validate(value, properties[key], f"{path}.{key}", errors)

    elif schema_type == "array":
        if not isinstance(data, list):
            errors.append(f"{path}: expected array, got {type(data).__name__}")
            return
        min_items = schema.get("minItems", 0)
        max_items = schema.get("maxItems", float("inf"))
        if len(data) < min_items:
            errors.append(f"{path}: array has {len(data)} items, minimum is {min_items}")
        if len(data) > max_items:
            errors.append(f"{path}: array has {len(data)} items, maximum is {max_items}")
        items_schema = schema.get("items", {})
        for i, item in enumerate(data):
            _validate(item, items_schema, f"{path}[{i}]", errors)

    elif schema_type == "string":
        if not isinstance(data, str):
            errors.append(f"{path}: expected string, got {type(data).__name__}")
            return
        enum_values = schema.get("enum")
        if enum_values and data not in enum_values:
            errors.append(f"{path}: '{data}' not in allowed values {enum_values}")

    elif schema_type == "number":
        if not isinstance(data, (int, float)):
            errors.append(f"{path}: expected number, got {type(data).__name__}")
            return
        minimum = schema.get("minimum")
        maximum = schema.get("maximum")
        if minimum is not None and data < minimum:
            errors.append(f"{path}: {data} is less than minimum {minimum}")
        if maximum is not None and data > maximum:
            errors.append(f"{path}: {data} is greater than maximum {maximum}")

    elif schema_type == "boolean":
        if not isinstance(data, bool):
            errors.append(f"{path}: expected boolean, got {type(data).__name__}")

    elif schema_type == "integer":
        if not isinstance(data, int) or isinstance(data, bool):
            errors.append(f"{path}: expected integer, got {type(data).__name__}")
```

### 步骤 2:پیدانتیک 风格 مدل تا طرح

构建一个最小的类到方案转换器――定义一个Python类,并自动生成它的JSON Schema――

```python
class SchemaField:
    def __init__(self, field_type, required=True, default=None, enum=None, minimum=None, maximum=None):
        self.field_type = field_type
        self.required = required
        self.default = default
        self.enum = enum
        self.minimum = minimum
        self.maximum = maximum

def python_type_to_schema(field):
    type_map = {
        str: "string",
        int: "integer",
        float: "number",
        bool: "boolean",
    }

    schema = {}

    if field.field_type in type_map:
        schema["type"] = type_map[field.field_type]
    elif field.field_type == list:
        schema["type"] = "array"
        schema["items"] = {"type": "string"}
    elif isinstance(field.field_type, dict):
        schema = field.field_type

    if field.enum:
        schema["enum"] = field.enum
    if field.minimum is not None:
        schema["minimum"] = field.minimum
    if field.maximum is not None:
        schema["maximum"] = field.maximum

    return schema

def model_to_schema(name, fields):
    properties = {}
    required = []

    for field_name, field in fields.items():
        properties[field_name] = python_type_to_schema(field)
        if field.required:
            required.append(field_name)

    return {
        "type": "object",
        "properties": properties,
        "required": required,
    }
```

### 步骤 3: فیلتر توکن محدود

模拟 محدود کردن رمزگذاری──给定一个部分 JSON string 和一个 schema,判断当前位点哪些代币 类别是有效的──

```python
def next_valid_tokens(partial_json, schema):
    stripped = partial_json.strip()

    if not stripped:
        return ["{"]

    try:
        json.loads(stripped)
        return ["<EOS>"]
    except json.JSONDecodeError:
        pass

    last_char = stripped[-1] if stripped else ""

    if last_char == "{":
        return ['"', "}"]
    elif last_char == '"':
        if stripped.endswith('":'):
            return ['"', "0-9", "true", "false", "null", "[", "{"]
        return ["a-z", '"']
    elif last_char == ":":
        return [" ", '"', "0-9", "true", "false", "null", "[", "{"]
    elif last_char == ",":
        return [" ", '"', "{", "["]
    elif last_char in "0123456789":
        return ["0-9", ".", ",", "}", "]"]
    elif last_char == "}":
        return [",", "}", "]", "<EOS>"]
    elif last_char == "]":
        return [",", "}", "<EOS>"]
    elif last_char == "[":
        return ['"', "0-9", "true", "false", "null", "{", "[", "]"]
    else:
        return ["any"]

def demonstrate_constrained_decoding():
    partial_states = [
        '',
        '{',
        '{"product"',
        '{"product":',
        '{"product": "Sony"',
        '{"product": "Sony",',
        '{"product": "Sony", "price":',
        '{"product": "Sony", "price": 348',
        '{"product": "Sony", "price": 348}',
    ]

    print(f"{'Partial JSON':<45} {'Valid Next Tokens'}")
    print("-" * 80)
    for state in partial_states:
        valid = next_valid_tokens(state, {})
        display = state if state else "(empty)"
        print(f"{display:<45} {valid}")
```

### مرحله 4: استخراج خط لوله

جمع آوری تمام محتوا در یک خط استخراج: تعریف طرح، شبیه سازی LLM 生成 ساختاری output،验证输出،并处理重试――

```python
def simulate_llm_extraction(text, schema, attempt=0):
    if "headphones" in text.lower() or "sony" in text.lower():
        if attempt == 0:
            return '{"product": "Sony WH-1000XM5", "price": 348.00, "in_stock": true, "categories": ["audio", "headphones"]}'
        return '{"product": "Sony WH-1000XM5", "price": 348.00, "in_stock": true}'

    if "laptop" in text.lower():
        return '{"product": "MacBook Pro 16", "price": 2499.00, "in_stock": false, "categories": ["computers"]}'

    return '{"product": "Unknown", "price": 0, "in_stock": false}'

def extract_with_retry(text, schema, max_retries=3):
    for attempt in range(max_retries):
        raw = simulate_llm_extraction(text, schema, attempt)

        try:
            data = json.loads(raw)
        except json.JSONDecodeError as e:
            print(f"  Attempt {attempt + 1}: JSON parse error -- {e}")
            continue

        errors = validate_schema(data, schema)
        if not errors:
            return data

        print(f"  Attempt {attempt + 1}: Schema validation errors -- {errors}")

    return None

product_schema = {
    "type": "object",
    "properties": {
        "product": {"type": "string"},
        "price": {"type": "number", "minimum": 0},
        "in_stock": {"type": "boolean"},
        "categories": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["product", "price", "in_stock"],
}
```

### مرحله 5:运行完整管道

```python
def run_demo():
    print("=" * 60)
    print("  Structured Output Pipeline Demo")
    print("=" * 60)

    print("\n--- Schema Definition ---")
    product_fields = {
        "product": SchemaField(str),
        "price": SchemaField(float, minimum=0),
        "in_stock": SchemaField(bool),
        "categories": SchemaField(list, required=False),
    }
    generated_schema = model_to_schema("Product", product_fields)
    print(json.dumps(generated_schema, indent=2))

    print("\n--- Schema Validation ---")
    test_cases = [
        ({"product": "Test", "price": 10.0, "in_stock": True}, "Valid object"),
        ({"product": "Test", "price": -5.0, "in_stock": True}, "Negative price"),
        ({"product": "Test", "in_stock": True}, "Missing price"),
        ({"product": "Test", "price": "ten", "in_stock": True}, "String as price"),
        ("not an object", "String instead of object"),
    ]

    for data, label in test_cases:
        errors = validate_schema(data, product_schema)
        status = "PASS" if not errors else f"FAIL: {errors}"
        print(f"  {label}: {status}")

    print("\n--- Constrained Decoding Simulation ---")
    demonstrate_constrained_decoding()

    print("\n--- Extraction Pipeline ---")
    texts = [
        "The Sony WH-1000XM5 headphones are priced at $348 and currently available.",
        "The new MacBook Pro 16-inch laptop costs $2499 but is sold out.",
        "This is a random sentence with no product info.",
    ]

    for text in texts:
        print(f"\n  Input: {text[:60]}...")
        result = extract_with_retry(text, product_schema)
        if result:
            print(f"  Output: {json.dumps(result)}")
        else:
            print(f"  Output: FAILED after retries")
```

## استفاده کن

### تولیدات ساختار یافته OpenAI

```python
# from openai import OpenAI
# from pydantic import BaseModel
#
# client = OpenAI()
#
# class Product(BaseModel):
#     product: str
#     price: float
#     in_stock: bool
#
# response = client.beta.chat.completions.parse(
#     model="gpt-5-mini",
#     messages=[
#         {"role": "system", "content": "Extract product information."},
#         {"role": "user", "content": "Sony WH-1000XM5, $348, in stock"},
#     ],
#     response_format=Product,
# )
#
# product = response.choices[0].message.parsed
# print(product.product, product.price, product.in_stock)
```

حالت ساختاری خروجی OpenAI در داخل با استفاده از رمزگذاری محدود است. هر توکن تولید شده توسط مدل تضمین شده است که با هم مطابقت پیدا کند.

### استفاده از ابزار انسان

```python
# import anthropic
#
# client = anthropic.Anthropic()
#
# response = client.messages.create(
#     model="claude-opus-4-7",
#     max_tokens=1024,
#     tools=[{
#         "name": "extract_product",
#         "description": "Extract product information from text",
#         "input_schema": {
#             "type": "object",
#             "properties": {
#                 "product": {"type": "string"},
#                 "price": {"type": "number"},
#                 "in_stock": {"type": "boolean"},
#             },
#             "required": ["product", "price", "in_stock"],
#         },
#     }],
#     messages=[{"role": "user", "content": "Extract: Sony WH-1000XM5, $348, in stock"}],
# )
```

استفاده از ابزار انسان شناسی  实现 ساختاری output――模型会发出一个工具调用,其中包含匹配 input_schema 的结构化参数――结果相同,API surface 不同――

### کتابخانه آموزگاران

```python
# pip install instructor
# import instructor
# from openai import OpenAI
# from pydantic import BaseModel
#
# client = instructor.from_openai(OpenAI())
#
# class Product(BaseModel):
#     product: str
#     price: float
#     in_stock: bool
#
# product = client.chat.completions.create(
#     model="gpt-5-mini",
#     response_model=Product,
#     messages=[{"role": "user", "content": "Sony WH-1000XM5, $348, in stock"}],
# )
```

آموزگار  بسته بندی هر مشتری LLM,并加入带验证的自动复试. اگر اولین بار آزمایش تایید 失败, آن را به عنوان یک اشتباه در زمینه ارسال به مدل,并要求模型修复输出.

## تحویلش بده

本课会产出 `outputs/prompt-structured-extractor.md` یک قالب پرامپت قابل تکرار، برای استفاده بر اساس تعریف طرح از هر متن استخراج داده های ساختاری.

دوباره مياد بيرون`outputs/skill-structured-outputs.md` یک چارچوب تصمیم گیری، برای استفاده بر اساس نیازهای قابلیت اطمینان و طرح  پیچیدگی انتخاب استراتژی های ساختاری و صادراتی درست

## تمرین

1. 扩展 شیما اعتبار دهنده,使其支持 `oneOf`(داده ها باید به درستی با یک از چندین طرح مطابقت داشته باشند)`Product`این موضوع، می تواند شکل متفاوتی داشته باشد.`Service`موضوع

2.  ساخت یک ابزار متفاوت از دو طرح، برای مقایسه دو طرح،并识别 تغییر شکسته شدن (( حذف زمینه های مورد نیاز  تغییر انواع) با تغییر های غیر شکسته شده ((新增选项领域、放宽限制) 

3. 实现 یک شبیه ساز رمزگذاری محدود واقعی تر.  تعیین یک JSON Schema و یک شامل 100 توکن لغت (خطاها، ارقام، امتیازات، کلمات کلیدی) ، مرحله به مرحله در طول نسل، در هر موقعیت از توکن های غیرفعال محافظت می کند.

4. 构建 یک مجموعه ارزیابی استخراج  ایجاد 50 条 محصول توصیف,并手工标签 JSON خروجی.  در تمام 50 条 上运行 آپ استخراج لوله,并衡 دقیق مطابقت, میدان سطح دقت و نوع مطابقت.

5. برای لوله استخراج خود 添加 اعتماد به نفس ── برای هر بخش استخراج، اعتماد به نفس مدل تخمین گذاری 🏻 بر اساس احتمال توکن، یا از طریق راه اندازی 3 次抽取并测量一致性) 🏻 خواهد بود پایین اعتماد به نفس 🏻 به بررسی مصنوعی نشان داده می شود🏻

## 关键术语

| Term | 人们通常怎么说 | 它实际意味着什么 |
|------|----------------|----------------------|
| JSON mode | “返回 JSON” | 一个 API flag，保证输出在语法上是有效 JSON，但不强制任何特定 schema |
| Structured output | “类型化 JSON” | 匹配特定 JSON Schema 的输出，具有正确的 key、type 和 constraint |
| Constrained decoding | “引导式生成” | 在每个 Token 位置屏蔽会产生无效输出的 Tokens——保证 100% schema compliance |
| JSON Schema | “一个 JSON template” | 用于描述 JSON 数据结构、type 和 constraint 的声明式语言（被 OpenAPI、JSON Forms 等使用） |
| Pydantic | “Python dataclasses+” | Python library，用于定义带有 type validation 的 data models，FastAPI 和 Instructor 使用它生成 JSON Schemas |
| Function calling | “Tool use” | LLM 输出结构化 function invocation（name + typed arguments），而不是 free text——OpenAI 和 Anthropic 都支持 |
| Instructor | “面向 LLMs 的 Pydantic” | Python library，用于包装 LLM clients 以返回经过验证的 Pydantic instances，并在 validation failure 时自动 retry |
| Token masking | “过滤 vocabulary” | 在 generation 期间将特定 Token probabilities 设为零，使模型无法生成它们 |
| Schema compliance | “匹配形状” | 输出包含每个 required field、正确 types、约束范围内的 values，并且没有额外的不允许字段 |
| Retry loop | “不断重试直到成功” | 将 validation errors 发回给模型，并要求它修复输出——Instructor 会自动执行这一点，最多重试到可配置上限 |

## 延伸阅读

- [OpenAI Structured Outputs Guide](https://platform.openai.com/docs/guides/structured-outputs)OpenAI API 中 مبتنی بر JSON Schema محدود کردن 官方文档
- [Willard & Louf, 2023——“Efficient Guided Generation for Large Language Models”](https://arxiv.org/abs/2307.09702)خطاط 论文, توصیف چگونگی استفاده از طرح های JSON 编译为有限状态机器以实现 Token 级约束
- [Instructor documentation](https://python.useinstructor.com/) استفاده از Pydantic اعتبار و تکرار از هر LLM 获取结构化输出标准库
- [Anthropic Tool Use Guide](https://docs.anthropic.com/en/docs/tool-use)Claude  چگونه از طریق استفاده از ابزار 和 JSON Schema input_schema 实现 ساختاری output
- [JSON Schema specification](https://json-schema.org/) تمام اصلی ساختاری output  سیستم استفاده از زبان طرح 完整规范
- [Outlines library](https://github.com/outlines-dev/outlines) استفاده از regex 和编译为有限状态机的 JSON Schema 进行开源 محدود نسل
- [Dong et al., “XGrammar: Flexible and Efficient Structured Generation Engine for Large Language Models” (MLSys 2025)](https://arxiv.org/abs/2411.15100) حال حاضر پیشرفته ترین موتور گرائمر؛ جمع آوری اتوماتیک فشار، می تواند با سرعت حدود 100 ns / Token محافظت از Token ها باشد.
- [Beurer-Kellner et al., “Prompting Is Programming: A Query Language for Large Language Models” (LMQL)](https://arxiv.org/abs/2212.06094)LMQL 论文,将限制解码表述为带有类型和值限制的查询语言──
- [Microsoft Guidance (framework docs)](https://github.com/guidance-ai/guidance)تولید محدود مبتنی بر قالب؛خطوط عمودی و XGrammar 补充

"use strict";

/*
 * Python 模块管理：展示 Pyodide 可直接加载的 180 个常用模块，支持搜索、
 * 分类筛选、手动预加载并同步状态。运行代码时 Pyodide 仍会自动加载 import 的包。
 */
(() => {
  function mod(pkg, category, usage, zh, en) {
    return { pkg, category, usage, desc: { "zh-CN": zh, en } };
  }

  const CATALOG = [
    /* ---------- 数据分析 / Data analysis ---------- */
    mod(
      "numpy",
      "data",
      "import numpy as np",
      "多维数组与向量化计算，科学计算的基础库。",
      "Multidimensional arrays and vectorized numerics, the foundation of scientific computing."
    ),
    mod(
      "pandas",
      "data",
      "import pandas as pd",
      "表格数据分析与清洗，核心是 DataFrame。",
      "Tabular data analysis and cleaning with DataFrames."
    ),
    mod(
      "xarray",
      "data",
      "import xarray as xr",
      "带标签的多维数组，适合气象与科学数据集。",
      "Labeled multidimensional arrays for climate and scientific datasets."
    ),
    mod(
      "h5py",
      "data",
      "import h5py",
      "读写 HDF5 层次化数据文件。",
      "Read and write hierarchical HDF5 data files."
    ),
    mod(
      "netcdf4",
      "data",
      "from netCDF4 import Dataset",
      "读写 NetCDF 气候与海洋数据。",
      "Read and write NetCDF climate and ocean data."
    ),
    mod(
      "zarr",
      "data",
      "import zarr",
      "分块压缩数组，适合大规模与并行存储。",
      "Chunked, compressed arrays for large-scale and parallel storage."
    ),
    mod(
      "fastparquet",
      "data",
      "import fastparquet",
      "高性能 Parquet 列式文件读写。",
      "Fast reading and writing of columnar Parquet files."
    ),
    mod(
      "fsspec",
      "data",
      "import fsspec",
      "统一访问本地、内存与远程文件系统。",
      "A unified interface to local, memory and remote filesystems."
    ),
    mod(
      "smart-open",
      "data",
      "from smart_open import open",
      "用统一方式打开本地与云端文件。",
      "Open local and cloud-hosted files through one API."
    ),
    mod(
      "numcodecs",
      "data",
      "import numcodecs",
      "为 Zarr 等数组提供压缩与过滤器。",
      "Compression codecs and filters for Zarr-style arrays."
    ),
    mod(
      "pyshp",
      "data",
      "import shapefile",
      "读写 ESRI Shapefile 地理矢量数据。",
      "Read and write ESRI Shapefile geospatial vector data."
    ),

    /* ---------- 数学与科学 / Math & science ---------- */
    mod(
      "scipy",
      "math",
      "import scipy",
      "科学计算：优化、积分、插值、统计与线代。",
      "Scientific computing: optimization, integration, interpolation, statistics and linear algebra."
    ),
    mod(
      "sympy",
      "math",
      "import sympy as sp",
      "符号数学：化简、解方程、微积分与矩阵。",
      "Symbolic math: simplification, equation solving, calculus and matrices."
    ),
    mod(
      "mpmath",
      "math",
      "import mpmath",
      "任意精度浮点与特殊函数计算。",
      "Arbitrary-precision floating point and special functions."
    ),
    mod(
      "networkx",
      "math",
      "import networkx as nx",
      "图与网络分析：路径、连通分量与中心性。",
      "Graph and network analysis: paths, components and centrality."
    ),
    mod(
      "igraph",
      "math",
      "import igraph",
      "高性能图算法与网络分析。",
      "High-performance graph algorithms and network analysis."
    ),
    mod(
      "pywavelets",
      "math",
      "import pywt",
      "小波变换、离散小波与信号分析。",
      "Wavelet transforms for signal and image analysis."
    ),
    mod(
      "uncertainties",
      "math",
      "from uncertainties import ufloat",
      "自动传播测量误差与不确定度。",
      "Automatic propagation of measurement errors and uncertainty."
    ),
    mod(
      "unyt",
      "math",
      "import unyt",
      "带单位的 NumPy 数组与物理量计算。",
      "NumPy arrays with physical units and dimensional analysis."
    ),
    mod(
      "gmpy2",
      "math",
      "import gmpy2",
      "高精度整数、有理数与数论运算。",
      "High-precision integers, rationals and number theory."
    ),
    mod(
      "python-flint",
      "math",
      "import flint",
      "任意精度数论、多项式与矩阵。",
      "Arbitrary-precision number theory, polynomials and matrices."
    ),
    mod(
      "nlopt",
      "math",
      "import nlopt",
      "非线性优化算法集合。",
      "A collection of nonlinear optimization algorithms."
    ),
    mod(
      "cvxpy-base",
      "math",
      "import cvxpy as cp",
      "凸优化建模与求解。",
      "Convex optimization modeling and solving."
    ),
    mod(
      "autograd",
      "math",
      "from autograd import grad",
      "自动微分，支持 NumPy 风格代码。",
      "Automatic differentiation for NumPy-style code."
    ),
    mod(
      "astropy",
      "math",
      "from astropy import units as u",
      "天文计算：坐标、时间、单位与 FITS。",
      "Astronomy: coordinates, time, units and FITS files."
    ),
    mod(
      "biopython",
      "math",
      "from Bio import SeqIO",
      "生物信息学：序列、比对与结构解析。",
      "Bioinformatics: sequences, alignments and structure parsing."
    ),
    mod(
      "coolprop",
      "math",
      "from CoolProp.CoolProp import PropsSI",
      "流体热物性数据库与热力学计算。",
      "Thermophysical property database and thermodynamic calculations."
    ),

    /* ---------- 可视化 / Visualization ---------- */
    mod(
      "matplotlib",
      "plot",
      "import matplotlib.pyplot as plt",
      "绘制折线图、柱状图等静态图表。",
      "Render line, bar and other static charts."
    ),
    mod(
      "bokeh",
      "plot",
      "from bokeh.plotting import figure",
      "交互式浏览器图表与数据应用。",
      "Interactive browser charts and data applications."
    ),
    mod(
      "altair",
      "plot",
      "import altair as alt",
      "基于 Vega-Lite 的声明式统计图表。",
      "Declarative statistical charts built on Vega-Lite."
    ),
    mod(
      "svgwrite",
      "plot",
      "import svgwrite",
      "生成 SVG 矢量图形与图表。",
      "Generate SVG vector graphics and diagrams."
    ),
    mod(
      "wordcloud",
      "plot",
      "from wordcloud import WordCloud",
      "从文本生成词云图。",
      "Generate word clouds from text."
    ),
    mod(
      "cartopy",
      "plot",
      "import cartopy.crs as ccrs",
      "地图投影与地理数据可视化。",
      "Map projections and geospatial visualization."
    ),
    mod(
      "contourpy",
      "plot",
      "from contourpy import contour_generator",
      "计算等值线与等值面轮廓。",
      "Compute contour lines and filled contours."
    ),
    mod(
      "fonttools",
      "plot",
      "from fontTools import ttLib",
      "读取、修改与生成字体文件。",
      "Inspect, modify and generate font files."
    ),

    /* ---------- 机器学习 / Machine learning ---------- */
    mod(
      "scikit-learn",
      "ml",
      "from sklearn import datasets",
      "经典机器学习：分类、回归、聚类与评估。",
      "Classic machine learning: classification, regression, clustering and evaluation."
    ),
    mod(
      "xgboost",
      "ml",
      "import xgboost as xgb",
      "梯度提升树，适合表格数据建模。",
      "Gradient-boosted trees for tabular modeling."
    ),
    mod(
      "lightgbm",
      "ml",
      "import lightgbm as lgb",
      "高效梯度提升框架，训练速度快。",
      "Efficient gradient boosting with fast training."
    ),
    mod(
      "nltk",
      "ml",
      "import nltk",
      "自然语言处理：分词、词性标注与语料。",
      "Natural language processing: tokenization, tagging and corpora."
    ),
    mod(
      "gensim",
      "ml",
      "import gensim",
      "主题建模与词向量训练。",
      "Topic modeling and word-vector training."
    ),
    mod(
      "river",
      "ml",
      "from river import linear_model",
      "在线学习与流式机器学习。",
      "Online and streaming machine learning."
    ),
    mod(
      "joblib",
      "ml",
      "import joblib",
      "并行计算与模型持久化工具。",
      "Parallel computing and model persistence utilities."
    ),
    mod(
      "threadpoolctl",
      "ml",
      "from threadpoolctl import threadpool_limits",
      "控制底层 BLAS 线程池数量。",
      "Control the thread count of underlying BLAS pools."
    ),
    mod(
      "statsmodels",
      "ml",
      "import statsmodels.api as sm",
      "统计建模、回归与时间序列分析。",
      "Statistical modeling, regression and time-series analysis."
    ),
    mod(
      "patsy",
      "ml",
      "import patsy",
      "用公式语法构建设计矩阵。",
      "Build design matrices with formula syntax."
    ),

    /* ---------- 文件与文本 / Files & text ---------- */
    mod(
      "beautifulsoup4",
      "files",
      "from bs4 import BeautifulSoup",
      "解析 HTML/XML 并提取页面结构。",
      "Parse HTML/XML markup and extract page structure."
    ),
    mod(
      "lxml",
      "files",
      "from lxml import etree",
      "高性能 XML/HTML 解析与 XPath。",
      "High-performance XML/HTML parsing with XPath."
    ),
    mod(
      "pyyaml",
      "files",
      "import yaml",
      "读写 YAML 配置与数据文件。",
      "Read and write YAML configuration and data files."
    ),
    mod(
      "ruamel-yaml",
      "files",
      "from ruamel.yaml import YAML",
      "保留注释与顺序的 YAML 读写。",
      "YAML with comments and ordering preserved."
    ),
    mod(
      "strictyaml",
      "files",
      "from strictyaml import load",
      "带模式校验的安全 YAML 解析。",
      "Safe, schema-validated YAML parsing."
    ),
    mod(
      "xlrd",
      "files",
      "import xlrd",
      "读取旧版 Excel .xls 工作簿。",
      "Read legacy Excel .xls workbooks."
    ),
    mod(
      "python-magic",
      "files",
      "import magic",
      "根据内容识别文件类型。",
      "Identify file types from their contents."
    ),
    mod(
      "bleach",
      "files",
      "import bleach",
      "清洗 HTML 并过滤不安全的标签。",
      "Sanitize HTML and strip unsafe markup."
    ),
    mod(
      "html5lib",
      "files",
      "import html5lib",
      "按 HTML5 规范解析与序列化文档。",
      "Parse and serialize documents per the HTML5 spec."
    ),
    mod(
      "docutils",
      "files",
      "from docutils.core import publish_doctree",
      "解析 reStructuredText 文档。",
      "Parse reStructuredText documents."
    ),
    mod(
      "markupsafe",
      "files",
      "from markupsafe import escape",
      "为模板输出转义 HTML 特殊字符。",
      "Escape HTML characters for template output."
    ),
    mod(
      "pygments",
      "files",
      "from pygments import highlight",
      "语法高亮与代码格式化。",
      "Syntax highlighting and code formatting."
    ),

    /* ---------- 图像与多媒体 / Images & media ---------- */
    mod(
      "pillow",
      "image",
      "from PIL import Image",
      "图像处理：缩放、裁剪、滤镜与格式转换。",
      "Image processing: resize, crop, filters and conversion."
    ),
    mod(
      "pillow-heif",
      "image",
      "from pillow_heif import register_heif_opener",
      "让 Pillow 读写 HEIF/HEIC 图像。",
      "HEIF/HEIC image support for Pillow."
    ),
    mod(
      "opencv-python",
      "image",
      "import cv2",
      "计算机视觉：图像处理与特征检测。",
      "Computer vision: image processing and feature detection."
    ),
    mod(
      "scikit-image",
      "image",
      "from skimage import io, filters",
      "图像分割、滤波与测量算法。",
      "Image segmentation, filtering and measurement."
    ),
    mod(
      "imageio",
      "image",
      "import imageio.v3 as iio",
      "统一的图像与视频读写接口。",
      "Unified image and video input/output."
    ),
    mod(
      "colorspacious",
      "image",
      "import colorspacious",
      "色彩空间转换与感知均匀色差。",
      "Color-space conversion and perceptual color difference."
    ),
    mod(
      "cmyt",
      "image",
      "import cmyt",
      "科学配色方案与色图工具。",
      "Scientific color maps and palette utilities."
    ),
    mod(
      "pyclipper",
      "image",
      "import pyclipper",
      "多边形裁剪与偏移运算。",
      "Polygon clipping and offsetting."
    ),
    mod(
      "pygame-ce",
      "image",
      "import pygame",
      "2D 游戏与多媒体应用开发。",
      "2D games and multimedia applications."
    ),
    mod(
      "pyxel",
      "image",
      "import pyxel",
      "复古像素风游戏引擎。",
      "Retro pixel-art game engine."
    ),

    /* ---------- 地理与空间 / Geography & spatial ---------- */
    mod(
      "shapely",
      "geo",
      "import shapely",
      "平面几何对象的创建、谓词判断与空间运算。",
      "Planar geometry objects, predicates and spatial operations."
    ),
    mod(
      "pyproj",
      "geo",
      "import pyproj",
      "地理坐标转换、地图投影与大地测量计算。",
      "Coordinate transformations, map projections and geodesic calculations."
    ),
    mod(
      "fiona",
      "geo",
      "import fiona",
      "读写 Shapefile、GeoJSON 等矢量数据源。",
      "Read and write vector data sources such as Shapefile and GeoJSON."
    ),
    mod(
      "geopandas",
      "geo",
      "import geopandas as gpd",
      "基于 pandas 的 GeoDataFrame 空间数据分析。",
      "Spatial data analysis with pandas-style GeoDataFrames."
    ),
    mod(
      "xyzservices",
      "geo",
      "import xyzservices",
      "在线底图服务的名称、URL 与属性目录。",
      "A catalog of tile providers, URLs and metadata for basemaps."
    ),
    mod(
      "gsw",
      "geo",
      "import gsw",
      "海水热力学与海洋观测数据处理。",
      "Seawater thermodynamics and oceanographic data processing."
    ),
    mod(
      "cftime",
      "geo",
      "import cftime",
      "气候与地球科学中的非标准日历时间。",
      "Non-standard calendar dates for climate and earth science."
    ),

    /* ---------- 网络与接口 / Web & network ---------- */
    mod(
      "requests",
      "web",
      "import requests",
      "简洁的 HTTP 请求库，支持会话与响应解析。",
      "Simple HTTP requests with sessions and response parsing."
    ),
    mod(
      "aiohttp",
      "web",
      "import aiohttp",
      "异步 HTTP 客户端与服务端。",
      "Asynchronous HTTP client and server."
    ),
    mod(
      "urllib3",
      "web",
      "import urllib3",
      "底层 HTTP 连接池与重试机制。",
      "Low-level HTTP connection pooling and retries."
    ),
    mod(
      "pyodide-http",
      "web",
      "import pyodide_http; pyodide_http.patch_all()",
      "让 requests 等库在 Pyodide 中工作。",
      "Make requests-style libraries work inside Pyodide."
    ),
    mod(
      "pydantic",
      "web",
      "from pydantic import BaseModel",
      "基于类型提示的数据校验与序列化。",
      "Type-hint based data validation and serialization."
    ),
    mod(
      "msgspec",
      "web",
      "import msgspec",
      "高性能的结构化数据序列化。",
      "High-performance structured data serialization."
    ),
    mod(
      "orjson",
      "web",
      "import orjson",
      "快速的 JSON 编码与解码。",
      "Fast JSON encoding and decoding."
    ),
    mod(
      "simplejson",
      "web",
      "import simplejson",
      "兼容标准库的增强 JSON 工具。",
      "Enhanced JSON utilities compatible with the standard library."
    ),
    mod(
      "msgpack",
      "web",
      "import msgpack",
      "MessagePack 二进制序列化。",
      "MessagePack binary serialization."
    ),
    mod(
      "jinja2",
      "web",
      "from jinja2 import Template",
      "模板引擎，生成 HTML、文本与配置。",
      "Template engine for HTML, text and configuration."
    ),
    mod(
      "nh3",
      "web",
      "import nh3",
      "快速、安全的 HTML 清洗器。",
      "Fast and safe HTML sanitizer."
    ),
    mod(
      "jsonschema",
      "web",
      "import jsonschema",
      "用 JSON Schema 校验数据结构。",
      "Validate data structures with JSON Schema."
    ),

    /* ---------- 数据库 / Databases ---------- */
    mod(
      "duckdb",
      "database",
      "import duckdb",
      "进程内 OLAP 数据库，直接用 SQL 查询。",
      "In-process OLAP database with SQL."
    ),
    mod(
      "sqlalchemy",
      "database",
      "import sqlalchemy as sa",
      "Python SQL 工具包与 ORM。",
      "Python SQL toolkit and ORM."
    ),
    mod(
      "peewee",
      "database",
      "from peewee import Model",
      "轻量级 ORM 与数据库访问层。",
      "Lightweight ORM and database access layer."
    ),
    mod(
      "pyiceberg",
      "database",
      "from pyiceberg.catalog import Catalog",
      "读写 Apache Iceberg 表与目录。",
      "Read and write Apache Iceberg tables and catalogs."
    ),

    /* ---------- 开发与工具 / Developer tools ---------- */
    mod(
      "rich",
      "tools",
      "from rich import print",
      "终端富文本、表格、进度条与日志。",
      "Rich terminal text, tables, progress bars and logs."
    ),
    mod(
      "tqdm",
      "tools",
      "from tqdm import tqdm",
      "循环与任务的进度条。",
      "Progress bars for loops and tasks."
    ),
    mod(
      "click",
      "tools",
      "import click",
      "快速构建命令行界面。",
      "Build command-line interfaces quickly."
    ),
    mod(
      "attrs",
      "tools",
      "import attrs",
      "简洁的类定义、校验与序列化。",
      "Concise class definitions with validation."
    ),
    mod(
      "cachetools",
      "tools",
      "from cachetools import cached, LRUCache",
      "常用缓存策略与装饰器。",
      "Common caching strategies and decorators."
    ),
    mod(
      "sortedcontainers",
      "tools",
      "from sortedcontainers import SortedList",
      "有序列表、字典与集合。",
      "Sorted lists, dictionaries and sets."
    ),
    mod(
      "more-itertools",
      "tools",
      "from more_itertools import chunked",
      "扩展 itertools 的迭代工具。",
      "Extended iteration utilities beyond itertools."
    ),
    mod(
      "bitarray",
      "tools",
      "from bitarray import bitarray",
      "紧凑的位数组与位运算。",
      "Compact bit arrays and bit operations."
    ),
    mod(
      "cloudpickle",
      "tools",
      "import cloudpickle",
      "序列化函数、闭包与交互式对象。",
      "Serialize functions, closures and interactive objects."
    ),
    mod(
      "regex",
      "tools",
      "import regex",
      "功能更强、兼容 re 的正则表达式库。",
      "A more powerful regular-expression library."
    ),
    mod(
      "pyparsing",
      "tools",
      "import pyparsing",
      "用组合语法构建文本解析器。",
      "Build text parsers with composable grammars."
    ),
    mod(
      "python-dateutil",
      "tools",
      "from dateutil import parser",
      "强大的日期解析与相对时间计算。",
      "Flexible date parsing and relative date arithmetic."
    ),
    mod(
      "cryptography",
      "tools",
      "from cryptography.fernet import Fernet",
      "现代加密、证书与安全原语。",
      "Modern cryptography, certificates and primitives."
    ),
    mod(
      "bcrypt",
      "tools",
      "import bcrypt",
      "安全的密码哈希算法。",
      "Secure password hashing."
    ),
    mod(
      "pynacl",
      "tools",
      "import nacl",
      "基于 libsodium 的加密与签名。",
      "Encryption and signatures powered by libsodium."
    ),
    mod(
      "zstandard",
      "tools",
      "import zstandard as zstd",
      "高速 Zstandard 压缩与解压。",
      "Fast Zstandard compression and decompression."
    ),
    mod(
      "brotli",
      "tools",
      "import brotli",
      "Brotli 压缩与解压。",
      "Brotli compression and decompression."
    ),

    /* ---------- 开发与测试 / Development & testing ---------- */
    mod(
      "pytest",
      "dev",
      "import pytest",
      "编写与运行单元测试、夹具和参数化用例。",
      "Write and run unit tests, fixtures and parametrized cases."
    ),
    mod(
      "pytest-asyncio",
      "dev",
      "import pytest_asyncio",
      "为 pytest 提供 asyncio 异步测试支持。",
      "Async test support for pytest."
    ),
    mod(
      "pytest-benchmark",
      "dev",
      "import pytest_benchmark",
      "在 pytest 中测量并比较代码性能。",
      "Benchmark and compare code performance inside pytest."
    ),
    mod(
      "coverage",
      "dev",
      "import coverage",
      "统计测试覆盖的代码行与分支。",
      "Measure line and branch coverage of test suites."
    ),
    mod(
      "mypy",
      "dev",
      "import mypy",
      "静态类型检查，发现类型注解问题。",
      "Static type checking for annotated Python code."
    ),
    mod(
      "jedi",
      "dev",
      "import jedi",
      "代码补全、跳转定义与静态分析。",
      "Code completion, go-to-definition and static analysis."
    ),
    mod(
      "libcst",
      "dev",
      "import libcst as cst",
      "保留格式信息的 Python 语法树与自动改写。",
      "Concrete syntax trees for format-preserving Python codemods."
    ),
    mod(
      "asttokens",
      "dev",
      "import asttokens",
      "为 AST 节点恢复精确的源码位置与文本。",
      "Attach precise source positions and text to AST nodes."
    ),
    mod(
      "pyinstrument",
      "dev",
      "from pyinstrument import Profiler",
      "低开销的调用栈性能分析器。",
      "A low-overhead statistical profiler for Python."
    ),
    mod(
      "packaging",
      "dev",
      "from packaging.version import Version",
      "版本号解析、比较与依赖规范处理。",
      "Version parsing, comparison and dependency specifiers."
    ),
    mod(
      "cbor-diag",
      "dev",
      "import cbor_diag",
      "CBOR 二进制数据的诊断与转换工具。",
      "Diagnostic tools for CBOR binary data."
    ),
    mod(
      "xxhash",
      "dev",
      "import xxhash",
      "极快的非加密哈希，适合校验与分片。",
      "Extremely fast non-cryptographic hashing for checksums and sharding."
    ),
    mod(
      "mmh3",
      "dev",
      "import mmh3",
      "MurmurHash3 哈希与一致性哈希场景。",
      "MurmurHash3 hashing for checksums and consistent hashing."
    ),

    /* ---------- 第十二轮新增 / Round 12 additions ---------- */
    mod(
      "newick",
      "math",
      "import newick",
      "解析与生成 Newick 格式的系统发生树。",
      "Parse and write phylogenetic trees in Newick format."
    ),
    mod(
      "boost-histogram",
      "data",
      "import boost_histogram as bh",
      "高性能多维直方图，支持加权填充与多种轴。",
      "High-performance multidimensional histograms with weighted filling and rich axes."
    ),
    mod(
      "clarabel",
      "math",
      "import clarabel",
      "凸优化求解器，支持线性、二次与锥规划。",
      "Convex optimization solver for linear, quadratic and conic programs."
    ),
    mod(
      "pyerfa",
      "math",
      "import erfa",
      "天文基础函数：时间、坐标、岁差与章动计算。",
      "Astronomical routines for time, coordinates, precession and nutation."
    ),
    mod(
      "primecountpy",
      "math",
      "from primecountpy import prime_pi",
      "快速计算素数计数函数 π(x) 与相关数论量。",
      "Fast computation of the prime-counting function π(x) and related quantities."
    ),
    mod(
      "cycler",
      "plot",
      "from cycler import cycler",
      "组合颜色、线型与标记，生成可循环的绘图样式。",
      "Compose cycling styles from colors, line styles and markers."
    ),
    mod(
      "kiwisolver",
      "plot",
      "from kiwisolver import Solver",
      "用约束求解器精确布局图表元素与标签。",
      "Constraint solver for precisely laying out chart elements and labels."
    ),
    mod(
      "pyheif",
      "image",
      "import pyheif",
      "读写 HEIF/HEIC 图像，补充 Pillow 格式支持。",
      "Read and write HEIF/HEIC images to extend Pillow support."
    ),
    mod(
      "atomicwrites",
      "files",
      "from atomicwrites import atomic_write",
      "原子写入文件，避免中断导致内容损坏。",
      "Write files atomically so interrupted writes cannot corrupt data."
    ),
    mod(
      "cramjam",
      "files",
      "import cramjam",
      "多种高速压缩算法：Snappy、LZ4、Zstd 等。",
      "High-speed compression codecs including Snappy, LZ4 and Zstd."
    ),
    mod(
      "tomli",
      "files",
      "import tomli",
      "读取 TOML 配置文件，兼容标准库 tomllib 接口。",
      "Read TOML configuration files with a tomllib-compatible API."
    ),
    mod(
      "tomli-w",
      "files",
      "import tomli_w",
      "将字典写入 TOML 配置文件。",
      "Write Python dictionaries out as TOML configuration files."
    ),
    mod(
      "certifi",
      "web",
      "import certifi",
      "提供 Mozilla 维护的 CA 根证书包。",
      "Mozilla-maintained bundle of CA root certificates."
    ),
    mod(
      "charset-normalizer",
      "web",
      "from charset_normalizer import from_bytes",
      "从字节流自动检测文本编码。",
      "Detect text encodings automatically from raw bytes."
    ),
    mod(
      "idna",
      "web",
      "import idna",
      "国际化域名的编码与解码（IDNA）。",
      "Encode and decode internationalized domain names with IDNA."
    ),
    mod(
      "protobuf",
      "web",
      "import google.protobuf",
      "Protocol Buffers 消息定义与高效二进制序列化。",
      "Protocol Buffers message definitions and efficient binary serialization."
    ),
    mod(
      "webencodings",
      "web",
      "import webencodings",
      "处理 WHATWG 编码标签与解码器查询。",
      "Work with WHATWG encoding labels and decoder lookups."
    ),
    mod(
      "munch",
      "tools",
      "from munch import Munch",
      "支持属性访问的字典子类，配置读写更顺手。",
      "Dictionary subclass with attribute access for convenient configuration."
    ),
    mod(
      "prompt_toolkit",
      "tools",
      "from prompt_toolkit import prompt",
      "构建交互式命令行、自动补全与输入提示。",
      "Build interactive command lines with completion and input prompts."
    ),
    mod(
      "pytz",
      "tools",
      "import pytz",
      "历史时区数据库与本地化时间转换。",
      "Historical time-zone database and localized time conversion."
    ),
    mod(
      "termcolor",
      "tools",
      "from termcolor import colored",
      "为终端输出添加颜色与样式。",
      "Add colors and text styles to terminal output."
    ),
    mod(
      "texttable",
      "tools",
      "from texttable import Texttable",
      "生成对齐整齐的纯文本表格。",
      "Generate neatly aligned plain-text tables."
    ),
    mod(
      "toolz",
      "tools",
      "import toolz",
      "函数式迭代、组合与字典处理工具。",
      "Functional utilities for iteration, composition and dictionaries."
    ),
    mod(
      "wcwidth",
      "tools",
      "from wcwidth import wcswidth",
      "计算字符与字符串在终端中的显示宽度。",
      "Measure the display width of characters and strings in terminals."
    ),
    mod(
      "pycryptodome",
      "tools",
      "from Crypto.Cipher import AES",
      "自包含的加密算法、哈希与随机数工具包。",
      "Self-contained cryptographic ciphers, hashes and random utilities."
    ),
    mod(
      "logbook",
      "dev",
      "import logbook",
      "灵活的日志记录，支持分级、处理器与上下文。",
      "Flexible logging with levels, handlers and context information."
    ),
    mod(
      "parso",
      "dev",
      "import parso",
      "支持多种 Python 版本的解析器与语法树工具。",
      "Python parser and syntax-tree utilities across language versions."
    ),
    mod(
      "six",
      "dev",
      "import six",
      "Python 2/3 兼容层与常用兼容工具。",
      "Python 2/3 compatibility layer and common helpers."
    ),
    mod(
      "tblib",
      "dev",
      "import tblib",
      "让 traceback 可序列化，便于跨进程传递异常。",
      "Make tracebacks picklable so exceptions can cross process boundaries."
    ),
    mod(
      "typing-extensions",
      "dev",
      "from typing_extensions import TypedDict",
      "为旧版 Python 提供新的类型标注特性。",
      "Backport of newer typing features for older Python versions."
    ),
    mod(
      "micropip",
      "tools",
      "import micropip",
      "在浏览器中从 PyPI 按需安装纯 Python 包。",
      "Install pure-Python packages from PyPI on demand inside the browser."
    ),
    mod(
      "ipython",
      "dev",
      "from IPython.display import display",
      "交互式计算环境，提供富显示、补全与魔法命令。",
      "Interactive shell with rich display, completion and magic commands."
    ),
    mod(
      "traitlets",
      "dev",
      "from traitlets import Int",
      "为类提供带类型校验与默认值的配置属性。",
      "Typed configuration attributes with validation and defaults for classes."
    ),
    mod(
      "cffi",
      "dev",
      "import cffi",
      "在 Python 中调用 C 函数与结构体，浏览器端能力受限。",
      "Call C functions and structures from Python, with browser-side limits."
    ),
    mod(
      "pycparser",
      "dev",
      "import pycparser",
      "解析 C99 源码并生成抽象语法树。",
      "Parse C99 source code into an abstract syntax tree."
    ),
    mod(
      "decorator",
      "dev",
      "from decorator import decorator",
      "保留签名的装饰器辅助工具，简化函数包装。",
      "Decorator helpers that preserve signatures and simplify wrapping."
    ),
    mod(
      "cytoolz",
      "dev",
      "import cytoolz",
      "toolz 的 Cython 加速版函数式工具集。",
      "Cython-accelerated functional utilities from toolz."
    ),
    mod(
      "bitstring",
      "data",
      "from bitstring import BitArray",
      "以位为单位读写、拼接与转换二进制数据。",
      "Read, write, pack and convert binary data at the bit level."
    ),
    mod(
      "gdal",
      "geo",
      "from osgeo import gdal",
      "读写栅格与矢量地理数据，支持多种空间格式。",
      "Read and write raster and vector geospatial data in many formats."
    ),
    mod(
      "pysam",
      "data",
      "import pysam",
      "读取 BAM、CRAM、VCF 等基因组比对与变异文件。",
      "Read BAM, CRAM, VCF and other genomic alignment and variant files."
    ),
    mod(
      "tskit",
      "math",
      "import tskit",
      "高效存储与分析群体遗传树序列。",
      "Efficiently store and analyze tree sequences from population genetics."
    ),
    mod(
      "msprime",
      "math",
      "import msprime",
      "模拟群体遗传学中的重组、突变与迁移历史。",
      "Simulate recombination, mutation and migration histories in populations."
    ),
    mod(
      "sourmash",
      "data",
      "import sourmash",
      "用 k-mer 草图快速比较基因组与宏基因组样本。",
      "Compare genomes and metagenomes quickly using k-mer sketches."
    ),
    mod(
      "galpy",
      "math",
      "import galpy",
      "银河系动力学工具，支持轨道积分与势场模型。",
      "Galactic dynamics toolkit with orbit integration and potential models."
    ),
    mod(
      "rebound",
      "math",
      "import rebound",
      "N 体引力模拟，适合行星系统与碰撞实验。",
      "N-body gravity simulation for planetary systems and collision experiments."
    ),
    mod(
      "reboundx",
      "math",
      "import reboundx",
      "为 REBOUND 增加潮汐、自旋与相对论效应。",
      "Adds tides, spin and relativistic effects to REBOUND simulations."
    ),
    mod(
      "yt",
      "data",
      "import yt",
      "分析与可视化天体物理和体数据模拟结果。",
      "Analyze and visualize astrophysical and volumetric simulation data."
    ),
    mod(
      "pyxirr",
      "math",
      "import pyxirr",
      "计算 IRR、XIRR、NPV 等不规则现金流指标。",
      "Compute IRR, XIRR, NPV and other irregular cash-flow metrics."
    ),
    mod(
      "python-sat",
      "math",
      "from pysat.solvers import Solver",
      "SAT 布尔可满足性求解器与建模工具集。",
      "SAT Boolean satisfiability solvers and modeling tools."
    ),
    mod(
      "python-solvespace",
      "math",
      "import slvs",
      "几何约束求解，处理点、线、圆与装配约束。",
      "Geometric constraint solving for points, lines, circles and assemblies."
    ),
    mod(
      "swiglpk",
      "math",
      "import swiglpk",
      "GLPK 线性与混合整数规划求解器的 Python 绑定。",
      "Python bindings for the GLPK linear and mixed-integer solver."
    ),
    mod(
      "optlang",
      "math",
      "import optlang",
      "统一的数学优化建模接口，可切换多种求解器。",
      "A unified modeling interface for mathematical optimization across solvers."
    ),
    mod(
      "mne",
      "data",
      "import mne",
      "EEG/MEG 脑电与脑磁信号处理、可视化与分析。",
      "Process, visualize and analyze EEG and MEG brain signals."
    ),
    mod(
      "freesasa",
      "math",
      "import freesasa",
      "计算蛋白质结构的溶剂可及表面积。",
      "Compute solvent-accessible surface areas of protein structures."
    ),
    mod(
      "soupsieve",
      "web",
      "import soupsieve",
      "用 CSS 选择器匹配与筛选 HTML 文档。",
      "Match and filter HTML documents with CSS selectors."
    ),
    mod(
      "demes",
      "math",
      "import demes",
      "描述、验证与转换群体遗传学人口模型。",
      "Describe, validate and convert demographic models in population genetics."
    ),
    mod(
      "pplpy",
      "math",
      "import ppl",
      "凸多面体与线性约束的精确有理数运算。",
      "Exact rational arithmetic for convex polyhedra and linear constraints."
    ),
    mod(
      "jsonschema-specifications",
      "web",
      "import jsonschema_specifications",
      "提供 JSON Schema 官方元模式与规范数据。",
      "Provides the official JSON Schema metaschemas and specification data."
    ),
    mod(
      "tzdata",
      "tools",
      "import tzdata",
      "IANA 时区数据库，为 zoneinfo 提供时区数据。",
      "IANA time-zone database supplying data for zoneinfo."
    ),
    mod(
      "setuptools",
      "dev",
      "import setuptools",
      "构建、打包与安装 Python 项目的核心工具。",
      "Core toolkit for building, packaging and installing Python projects."
    ),
  ];

  /* 繁體中文（台灣）模組描述，與 CATALOG 分開存放以便維護。 */
  const ZH_TW_DESC = {
    "numpy": "多維陣列與向量化計算，科學計算的基礎函式庫。",
    "pandas": "表格資料分析與清洗，核心是 DataFrame。",
    "xarray": "帶標籤的多維陣列，適合氣象與科學資料集。",
    "h5py": "讀寫 HDF5 層次化資料檔案。",
    "netcdf4": "讀寫 NetCDF 氣候與海洋資料。",
    "zarr": "分塊壓縮陣列，適合大規模與平行儲存。",
    "fastparquet": "高效能 Parquet 列式檔案讀寫。",
    "fsspec": "統一存取本機、記憶體與遠端檔案系統。",
    "smart-open": "用統一方式開啟本機與雲端檔案。",
    "numcodecs": "為 Zarr 等陣列提供壓縮與篩選器。",
    "pyshp": "讀寫 ESRI Shapefile 地理向量資料。",
    "scipy": "科學計算：最佳化、積分、插值、統計與線代。",
    "sympy": "符號數學：化簡、解方程、微積分與矩陣。",
    "mpmath": "任意精度浮點與特殊函式計算。",
    "networkx": "圖與網路分析：路徑、連通分量與中心性。",
    "igraph": "高效能圖形演算法與網路分析。",
    "pywavelets": "小波變換、離散小波與訊號分析。",
    "uncertainties": "自動傳遞測量誤差與不確定度。",
    "unyt": "帶單位的 NumPy 陣列與物理量計算。",
    "gmpy2": "高精度整數、有理數與數論運算。",
    "python-flint": "任意精度數論、多項式與矩陣。",
    "nlopt": "非線性最佳化演算法集合。",
    "cvxpy-base": "凸最佳化建模與求解。",
    "autograd": "自動微分，支援 NumPy 風格程式碼。",
    "astropy": "天文計算：座標、時間、單位與 FITS。",
    "biopython": "生物資訊學：序列、比對與結構解析。",
    "coolprop": "流體熱物性資料庫與熱力學計算。",
    "matplotlib": "繪製折線圖、柱狀圖等靜態圖表。",
    "bokeh": "互動式瀏覽器圖表與資料應用。",
    "altair": "基於 Vega-Lite 的宣告式統計圖表。",
    "svgwrite": "生成 SVG 向量圖形與圖表。",
    "wordcloud": "從文字生成詞雲圖。",
    "cartopy": "地圖投影與地理資料視覺化。",
    "contourpy": "計算等值線與等值面輪廓。",
    "fonttools": "讀取、修改與生成字型檔案。",
    "scikit-learn": "經典機器學習：分類、迴歸、聚類與評估。",
    "xgboost": "梯度提升樹，適合表格資料建模。",
    "lightgbm": "高效能梯度提升框架，訓練速度快。",
    "nltk": "自然語言處理：分詞、詞性標註與語料。",
    "gensim": "主題建模與詞向量訓練。",
    "river": "線上學習與流式機器學習。",
    "joblib": "平行計算與模型持久化工具。",
    "threadpoolctl": "控制底層 BLAS 執行緒池數量。",
    "statsmodels": "統計建模、迴歸與時間序列分析。",
    "patsy": "用公式語法建置設計矩陣。",
    "beautifulsoup4": "解析 HTML/XML 並提取頁面結構。",
    "lxml": "高效能 XML/HTML 解析與 XPath。",
    "pyyaml": "讀寫 YAML 配置與資料檔案。",
    "ruamel-yaml": "保留註釋與順序的 YAML 讀寫。",
    "strictyaml": "帶模式校驗的安全 YAML 解析。",
    "xlrd": "讀取舊版 Excel .xls 工作簿。",
    "python-magic": "根據內容識別檔案型別。",
    "bleach": "清洗 HTML 並過濾不安全的標籤。",
    "html5lib": "按 HTML5 規範解析與序列化文件。",
    "docutils": "解析 reStructuredText 文件。",
    "markupsafe": "為模板輸出轉義 HTML 特殊字元。",
    "pygments": "語法高亮與程式碼格式化。",
    "pillow": "影像處理：縮放、裁切、濾鏡與格式轉換。",
    "pillow-heif": "讓 Pillow 讀寫 HEIF/HEIC 影像。",
    "opencv-python": "電腦視覺：影像處理與特徵偵測。",
    "scikit-image": "影像分割、濾波與測量演算法。",
    "imageio": "統一的影像與影片讀寫介面。",
    "colorspacious": "色彩空間轉換與感知均勻色差。",
    "cmyt": "科學配色方案與色圖工具。",
    "pyclipper": "多邊形裁切與偏移運算。",
    "pygame-ce": "2D 遊戲與多媒體應用開發。",
    "pyxel": "復古畫素風遊戲引擎。",
    "shapely": "平面幾何物件的建立、謂詞判斷與空間運算。",
    "pyproj": "地理座標轉換、地圖投影與大地測量計算。",
    "fiona": "讀寫 Shapefile、GeoJSON 等向量資料來源。",
    "geopandas": "基於 pandas 的 GeoDataFrame 空間資料分析。",
    "xyzservices": "線上底圖服務的名稱、URL 與屬性目錄。",
    "gsw": "海水熱力學與海洋觀測資料處理。",
    "cftime": "氣候與地球科學中的非標準日曆時間。",
    "requests": "簡潔的 HTTP 請求函式庫，支援工作階段與回應解析。",
    "aiohttp": "非同步 HTTP 客戶端與服務端。",
    "urllib3": "底層 HTTP 連線池與重試機制。",
    "pyodide-http": "讓 requests 等函式庫在 Pyodide 中工作。",
    "pydantic": "基於型別提示的資料校驗與序列化。",
    "msgspec": "高效能的結構化資料序列化。",
    "orjson": "快速的 JSON 編碼與解碼。",
    "simplejson": "相容標準函式庫的增強 JSON 工具。",
    "msgpack": "MessagePack 二進位序列化。",
    "jinja2": "模板引擎，生成 HTML、文字與配置。",
    "nh3": "快速、安全的 HTML 清洗器。",
    "jsonschema": "用 JSON Schema 校驗資料結構。",
    "duckdb": "行程內 OLAP 資料庫，直接用 SQL 查詢。",
    "sqlalchemy": "Python SQL 工具包與 ORM。",
    "peewee": "輕量級 ORM 與資料庫存取層。",
    "pyiceberg": "讀寫 Apache Iceberg 表與目錄。",
    "rich": "終端富文字、表格、進度條與日誌。",
    "tqdm": "迴圈與任務的進度條。",
    "click": "快速建置命令列介面。",
    "attrs": "簡潔的類定義、校驗與序列化。",
    "cachetools": "常用快取策略與裝飾器。",
    "sortedcontainers": "有序列表、字典與集合。",
    "more-itertools": "擴充 itertools 的迭代工具。",
    "bitarray": "緊湊的位陣列與位運算。",
    "cloudpickle": "序列化函式、閉包與互動式物件。",
    "regex": "功能更強、相容 re 的正規表示式函式庫。",
    "pyparsing": "用組合語法建置文字解析器。",
    "python-dateutil": "強大的日期解析與相對時間計算。",
    "cryptography": "現代加密、證書與安全原語。",
    "bcrypt": "安全的密碼雜湊演算法。",
    "pynacl": "基於 libsodium 的加密與簽名。",
    "zstandard": "高速 Zstandard 壓縮與解壓。",
    "brotli": "Brotli 壓縮與解壓。",
    "pytest": "編寫與執行單元測試、夾具和引數化用例。",
    "pytest-asyncio": "為 pytest 提供 asyncio 非同步測試支援。",
    "pytest-benchmark": "在 pytest 中測量並比較程式碼效能。",
    "coverage": "統計測試覆蓋的程式碼行與分支。",
    "mypy": "靜態型別檢查，發現型別註解問題。",
    "jedi": "程式碼補全、跳至定義與靜態分析。",
    "libcst": "保留格式資訊的 Python 語法樹與自動改寫。",
    "asttokens": "為 AST 節點還原精確的原始碼位置與文字。",
    "pyinstrument": "低負擔的呼叫堆疊效能分析器。",
    "packaging": "版本號解析、比較與相依性規範處理。",
    "cbor-diag": "CBOR 二進位制資料的診斷與轉換工具。",
    "xxhash": "極快的非加密雜湊，適合校驗與分片。",
    "mmh3": "MurmurHash3 雜湊與一致性雜湊場景。",
    "newick": "解析與產生 Newick 格式的系統發生樹。",
    "boost-histogram": "高效能多維直方圖，支援加權填充與多種軸。",
    "clarabel": "凸最佳化求解器，支援線性、二次與錐規劃。",
    "pyerfa": "天文基礎函式：時間、座標、歲差與章動計算。",
    "primecountpy": "快速計算質數計數函式 π(x) 與相關數論量。",
    "cycler": "組合顏色、線型與標記，產生可循環的繪圖樣式。",
    "kiwisolver": "用約束求解器精確配置圖表元素與標籤。",
    "pyheif": "讀寫 HEIF/HEIC 影像，補充 Pillow 格式支援。",
    "atomicwrites": "原子寫入檔案，避免中斷造成內容毀損。",
    "cramjam": "多種高速壓縮演算法：Snappy、LZ4、Zstd 等。",
    "tomli": "讀取 TOML 設定檔，相容標準函式庫 tomllib 介面。",
    "tomli-w": "將字典寫入 TOML 設定檔。",
    "certifi": "提供 Mozilla 維護的 CA 根憑證包。",
    "charset-normalizer": "從位元組流自動偵測文字編碼。",
    "idna": "國際化網域名稱的編碼與解碼（IDNA）。",
    "protobuf": "Protocol Buffers 訊息定義與高效二進位序列化。",
    "webencodings": "處理 WHATWG 編碼標籤與解碼器查詢。",
    "munch": "支援屬性存取的字典子類別，設定讀寫更順手。",
    "prompt_toolkit": "建置互動式命令列、自動補全與輸入提示。",
    "pytz": "歷史時區資料庫與在地化時間轉換。",
    "termcolor": "為終端輸出新增顏色與樣式。",
    "texttable": "產生對齊整齊的純文字表格。",
    "toolz": "函式式迭代、組合與字典處理工具。",
    "wcwidth": "計算字元與字串在終端中的顯示寬度。",
    "pycryptodome": "自包含的加密演算法、雜湊與亂數工具包。",
    "logbook": "彈性的日誌記錄，支援分級、處理器與內容脈絡。",
    "parso": "支援多種 Python 版本的解析器與語法樹工具。",
    "six": "Python 2/3 相容層與常用相容工具。",
    "tblib": "讓 traceback 可序列化，便於跨行程傳遞例外。",
    "typing-extensions": "為舊版 Python 提供新的型別標註特性。",
    "micropip": "在瀏覽器中依需求從 PyPI 安裝純 Python 套件。",
    "ipython": "互動式運算環境，提供豐富顯示、補全與魔法命令。",
    "traitlets": "為類別提供帶型別檢查與預設值的設定屬性。",
    "cffi": "在 Python 中呼叫 C 函式與結構體，瀏覽器端能力受限。",
    "pycparser": "解析 C99 原始碼並產生抽象語法樹。",
    "decorator": "保留簽章的裝飾器輔助工具，簡化函式包裝。",
    "cytoolz": "toolz 的 Cython 加速版函式式工具集。",
    "bitstring": "以位元為單位讀寫、拼接與轉換二進位資料。",
    "gdal": "讀寫柵格與向量地理資料，支援多種空間格式。",
    "pysam": "讀取 BAM、CRAM、VCF 等基因組比對與變異檔案。",
    "tskit": "高效儲存與分析群體遺傳樹序列。",
    "msprime": "模擬群體遺傳學中的重組、突變與遷移歷史。",
    "sourmash": "用 k-mer 草圖快速比較基因組與宏基因組樣本。",
    "galpy": "銀河系動力學工具，支援軌道積分與位勢模型。",
    "rebound": "N 體重力模擬，適合行星系統與碰撞實驗。",
    "reboundx": "為 REBOUND 增加潮汐、自旋與相對論效應。",
    "yt": "分析與視覺化天體物理和體資料模擬結果。",
    "pyxirr": "計算 IRR、XIRR、NPV 等不規則現金流指標。",
    "python-sat": "SAT 布林可滿足性求解器與建模工具集。",
    "python-solvespace": "幾何約束求解，處理點、線、圓與裝配約束。",
    "swiglpk": "GLPK 線性與混合整數規劃求解器的 Python 繫結。",
    "optlang": "統一的數學最佳化建模介面，可切換多種求解器。",
    "mne": "EEG/MEG 腦電與腦磁訊號處理、視覺化與分析。",
    "freesasa": "計算蛋白質結構的溶劑可及表面積。",
    "soupsieve": "用 CSS 選擇器比對與篩選 HTML 文件。",
    "demes": "描述、驗證與轉換群體遺傳學人口模型。",
    "pplpy": "凸多面體與線性約束的精確有理數運算。",
    "jsonschema-specifications": "提供 JSON Schema 官方中繼結構與規範資料。",
    "tzdata": "IANA 時區資料庫，為 zoneinfo 提供時區資料。",
    "setuptools": "建置、封裝與安裝 Python 專案的核心工具。",
  };

  /* 日本語・スペイン語のモジュール説明。 */
  const JA_DESC = {
    "numpy": "多次元配列とベクトル演算を提供する科学計算の基盤ライブラリです。",
    "pandas": "DataFrame を中心に表形式データを分析・整形するライブラリです。",
    "xarray": "ラベル付き多次元配列で気象や科学データを扱います。",
    "h5py": "階層構造を持つ HDF5 データファイルを読み書きします。",
    "netcdf4": "NetCDF 形式の気候・海洋データを読み書きします。",
    "zarr": "大規模データ向けのチャンク圧縮配列を扱います。",
    "fastparquet": "Parquet 形式の列指向ファイルを高速に読み書きします。",
    "fsspec": "ローカル、メモリ、リモートの各ファイルシステムを統一的に扱います。",
    "smart-open": "ローカルとクラウド上のファイルを共通の API で開きます。",
    "numcodecs": "Zarr 形式の配列向けの圧縮コーデックとフィルターです。",
    "pyshp": "ESRI Shapefile 形式の地理ベクトルデータを読み書きします。",
    "scipy": "最適化、積分、補間、統計、線形代数などの科学計算を提供します。",
    "sympy": "数式の簡約、方程式、微積分、行列を扱う記号数学ライブラリです。",
    "mpmath": "任意精度の浮動小数点演算と特殊関数を提供します。",
    "networkx": "経路や連結成分、中心性を分析するグラフ・ネットワーク用ライブラリです。",
    "igraph": "高速なグラフアルゴリズムとネットワーク分析を提供します。",
    "pywavelets": "信号や画像の解析に使うウェーブレット変換ライブラリです。",
    "uncertainties": "測定誤差と不確かさを自動で伝播計算します。",
    "unyt": "単位付きの NumPy 配列で物理量を計算し、次元解析も行えます。",
    "gmpy2": "高精度の整数、有理数、数論演算を高速に実行します。",
    "python-flint": "任意精度の数論、多項式、行列計算を提供します。",
    "nlopt": "非線形最適化アルゴリズムを多数収録したライブラリです。",
    "cvxpy-base": "凸最適化問題のモデリングと求解を行います。",
    "autograd": "NumPy スタイルのコードに自動微分を適用します。",
    "astropy": "座標、時刻、単位、FITS ファイルを扱う天文計算ライブラリです。",
    "biopython": "配列、アラインメント、構造解析などバイオインフォマティクス向けです。",
    "coolprop": "流体の熱物性データベースと熱力学計算を提供します。",
    "matplotlib": "折れ線グラフや棒グラフなどの静的なグラフを作成します。",
    "bokeh": "ブラウザで動くインタラクティブなグラフやデータアプリを作れます。",
    "altair": "Vega-Lite を基盤とする宣言型の統計グラフライブラリです。",
    "svgwrite": "SVG 形式のベクターグラフィックや図を生成します。",
    "wordcloud": "テキストからワードクラウド画像を生成します。",
    "cartopy": "地図投影と地理空間データの可視化を行います。",
    "contourpy": "等高線や塗りつぶしコンターを計算します。",
    "fonttools": "フォントファイルの読み取り、編集、生成を行います。",
    "scikit-learn": "分類、回帰、クラスタリング、評価を備えた定番の機械学習ライブラリです。",
    "xgboost": "表形式データのモデリングに適した勾配ブースティング決定木です。",
    "lightgbm": "高速な学習が特徴の勾配ブースティングフレームワークです。",
    "nltk": "トークン化、品詞タグ付け、コーパスを扱う自然言語処理ライブラリです。",
    "gensim": "トピックモデリングと単語ベクトルの学習を行います。",
    "river": "オンライン学習とストリーミング機械学習を提供します。",
    "joblib": "並列計算とモデルの永続化を支援するユーティリティです。",
    "threadpoolctl": "下層の BLAS スレッドプール数を制御します。",
    "statsmodels": "統計モデリング、回帰、時系列分析を行うライブラリです。",
    "patsy": "数式構文からデザイン行列を生成します。",
    "beautifulsoup4": "HTML/XML を解析してページ構造を抽出します。",
    "lxml": "XPath を備えた高性能な XML/HTML パーサーです。",
    "pyyaml": "YAML 形式の設定ファイルやデータを読み書きします。",
    "ruamel-yaml": "コメントと順序を保持したまま YAML を読み書きします。",
    "strictyaml": "スキーマ検証付きで安全に YAML を解析します。",
    "xlrd": "旧形式の Excel .xls ワークブックを読み取ります。",
    "python-magic": "ファイルの内容から種類を判別します。",
    "bleach": "HTML を無害化し、安全でないタグを除去します。",
    "html5lib": "HTML5 仕様に従って文書を解析・直列化します。",
    "docutils": "reStructuredText 形式の文書を解析します。",
    "markupsafe": "テンプレート出力用に HTML の特殊文字をエスケープします。",
    "pygments": "コードのシンタックスハイライトと整形を行います。",
    "pillow": "画像の拡大縮小、切り抜き、フィルター、形式変換を行います。",
    "pillow-heif": "Pillow で HEIF/HEIC 画像を読み書きできるようにします。",
    "opencv-python": "画像処理と特徴検出を提供するコンピュータービジョンライブラリです。",
    "scikit-image": "画像のセグメンテーション、フィルター、計測アルゴリズムを提供します。",
    "imageio": "画像と動画の入出力を統一して扱えるライブラリです。",
    "colorspacious": "色空間の変換と知覚的な色差の計算を行います。",
    "cmyt": "科学的なカラーマップと配色のユーティリティです。",
    "pyclipper": "多角形のクリッピングとオフセット演算を行います。",
    "pygame-ce": "2D ゲームやマルチメディアアプリを開発できます。",
    "pyxel": "レトロなピクセルアート調ゲームのエンジンです。",
    "shapely": "平面幾何オブジェクトの生成、述語判定、空間演算を行います。",
    "pyproj": "座標変換、地図投影、測地計算を提供します。",
    "fiona": "Shapefile や GeoJSON などのベクトルデータを読み書きします。",
    "geopandas": "pandas の GeoDataFrame で空間データを分析します。",
    "xyzservices": "オンライン地図タイル提供元の名称、URL、属性をまとめたカタログです。",
    "gsw": "海水の熱力学計算と海洋観測データの処理を行います。",
    "cftime": "気候・地球科学で使う非標準カレンダーの日時を扱います。",
    "requests": "セッションとレスポンス解析に対応した簡潔な HTTP クライアントです。",
    "aiohttp": "非同期の HTTP クライアントとサーバーを提供します。",
    "urllib3": "低水準の HTTP 接続プールと再試行機能を提供します。",
    "pyodide-http": "requests 系のライブラリを Pyodide 上で動作させます。",
    "pydantic": "型ヒントに基づくデータ検証とシリアライズを行います。",
    "msgspec": "高性能な構造化データのシリアライゼーションを提供します。",
    "orjson": "高速な JSON エンコードとデコードを提供します。",
    "simplejson": "標準ライブラリと互換性のある高機能 JSON ライブラリです。",
    "msgpack": "MessagePack 形式のバイナリシリアライゼーションを行います。",
    "jinja2": "HTML やテキスト、設定ファイルを生成するテンプレートエンジンです。",
    "nh3": "高速で安全な HTML サニタイザーです。",
    "jsonschema": "JSON Schema を使ってデータ構造を検証します。",
    "duckdb": "プロセス内で動く OLAP データベースで、SQL で直接クエリできます。",
    "sqlalchemy": "Python 用の SQL ツールキットと ORM です。",
    "peewee": "軽量な ORM とデータベースアクセス層を提供します。",
    "pyiceberg": "Apache Iceberg のテーブルとカタログを読み書きします。",
    "rich": "ターミナル向けのリッチなテキスト、表、進捗バー、ログを提供します。",
    "tqdm": "ループや処理の進捗バーを簡単に表示できます。",
    "click": "コマンドラインインターフェースを手早く構築できます。",
    "attrs": "簡潔なクラス定義に検証とシリアライズを加えます。",
    "cachetools": "一般的なキャッシュ戦略とデコレーターを提供します。",
    "sortedcontainers": "ソート済みのリスト、辞書、集合を提供します。",
    "more-itertools": "itertools を拡張する反復処理ユーティリティです。",
    "bitarray": "コンパクトなビット配列とビット演算を提供します。",
    "cloudpickle": "関数やクロージャ、対話的なオブジェクトをシリアライズします。",
    "regex": "re と互換性のある高機能な正規表現ライブラリです。",
    "pyparsing": "組み合わせ可能な文法でテキストパーサーを構築します。",
    "python-dateutil": "柔軟な日付解析と相対日付の計算を行います。",
    "cryptography": "最新の暗号化、証明書、セキュリティプリミティブを提供します。",
    "bcrypt": "安全なパスワードハッシュアルゴリズムを提供します。",
    "pynacl": "libsodium を基盤とした暗号化と署名を行います。",
    "zstandard": "高速な Zstandard 圧縮と展開を提供します。",
    "brotli": "Brotli 形式の圧縮と展開を行います。",
    "pytest": "ユニットテスト、フィクスチャー、パラメーター化テストを書いて実行します。",
    "pytest-asyncio": "pytest に asyncio の非同期テストサポートを追加します。",
    "pytest-benchmark": "pytest 内でコードの性能を測定・比較します。",
    "coverage": "テストによる行・分岐のカバレッジを計測します。",
    "mypy": "型アノテーション付き Python コードの静的型チェックを行います。",
    "jedi": "コード補完、定義ジャンプ、静的解析を提供します。",
    "libcst": "書式を保持したまま Python を書き換えられる具象構文木です。",
    "asttokens": "AST ノードに正確なソース位置とテキストを対応付けます。",
    "pyinstrument": "低オーバーヘッドで呼び出し履歴を解析するプロファイラーです。",
    "packaging": "バージョンの解析・比較と依存関係指定を扱います。",
    "cbor-diag": "CBOR バイナリデータの診断と変換を行うツールです。",
    "xxhash": "チェックサムやシャーディング向けの非常に高速な非暗号ハッシュです。",
    "mmh3": "MurmurHash3 によるハッシュと一貫性ハッシュを提供します。",
    "newick": "Newick 形式の系統樹を解析・生成します。",
    "boost-histogram": "重み付き集計や多様な軸に対応した高速な多次元ヒストグラムです。",
    "clarabel": "線形・二次・錐計画問題を解く凸最適化ソルバーです。",
    "pyerfa": "時刻、座標、歳差、章動を扱う天文学の基礎関数を提供します。",
    "primecountpy": "素数計数関数 π(x) などを高速に計算します。",
    "cycler": "色、線種、マーカーを組み合わせて循環する描画スタイルを作ります。",
    "kiwisolver": "制約ソルバーでグラフ要素やラベルの位置を精密に調整します。",
    "pyheif": "HEIF/HEIC 画像を読み書きし、Pillow の対応形式を補います。",
    "atomicwrites": "書き込みの中断による破損を防ぐため、ファイルをアトミックに保存します。",
    "cramjam": "Snappy、LZ4、Zstd などの高速圧縮コーデックをまとめて利用できます。",
    "tomli": "標準ライブラリ tomllib と互換性のある API で TOML 設定を読み込みます。",
    "tomli-w": "Python の辞書を TOML 設定ファイルとして書き出します。",
    "certifi": "Mozilla が管理する CA ルート証明書バンドルを提供します。",
    "charset-normalizer": "バイト列からテキストの文字コードを自動判定します。",
    "idna": "国際化ドメイン名を IDNA 方式でエンコード・デコードします。",
    "protobuf": "Protocol Buffers のメッセージ定義と高効率なバイナリシリアライズを行います。",
    "webencodings": "WHATWG の文字コードラベルとデコーダーの検索を扱います。",
    "munch": "属性アクセスに対応した辞書サブクラスで、設定の扱いが簡単になります。",
    "prompt_toolkit": "補完や入力プロンプトを備えた対話的なコマンドラインを構築します。",
    "pytz": "歴史的なタイムゾーンデータベースとローカル時刻への変換を行います。",
    "termcolor": "ターミナル出力に色や文字スタイルを付けます。",
    "texttable": "整列されたプレーンテキストの表を生成します。",
    "toolz": "反復処理、関数合成、辞書操作のための関数型ユーティリティです。",
    "wcwidth": "ターミナル上での文字や文字列の表示幅を計算します。",
    "pycryptodome": "暗号アルゴリズム、ハッシュ、乱数を含む自己完結型のツールキットです。",
    "logbook": "レベル、ハンドラー、コンテキストに対応した柔軟なログ記録を提供します。",
    "parso": "複数の Python バージョンに対応したパーサーと構文木ユーティリティです。",
    "six": "Python 2/3 の互換レイヤーと便利なヘルパーを提供します。",
    "tblib": "トレースバックをシリアライズ可能にし、プロセス間で例外を渡せます。",
    "typing-extensions": "古い Python でも新しい型ヒント機能を使えるようにします。",
    "micropip": "ブラウザー内で PyPI から純粋な Python パッケージを必要に応じてインストールします。",
    "ipython": "リッチ表示、補完、マジックコマンドを備えた対話型シェルです。",
    "traitlets": "クラスに型検証と既定値を持つ構成属性を追加します。",
    "cffi": "Python から C 関数や構造体を呼び出します。ブラウザーでは機能が制限されます。",
    "pycparser": "C99 のソースコードを解析して抽象構文木を生成します。",
    "decorator": "シグネチャを保ったまま関数を包むデコレーター支援ツールです。",
    "cytoolz": "toolz を Cython で高速化した関数型ユーティリティ集です。",
    "bitstring": "ビット単位でバイナリーデータを読み書き、連結、変換します。",
    "gdal": "ラスターおよびベクター地理空間データを各種形式で読み書きします。",
    "pysam": "BAM、CRAM、VCF などのゲノムアラインメントと変異ファイルを読みます。",
    "tskit": "集団遺伝学のツリーシーケンスを効率的に保存・解析します。",
    "msprime": "集団遺伝学における組換え、突然変異、移住の歴史をシミュレートします。",
    "sourmash": "k-mer スケッチでゲノムやメタゲノムのサンプルを素早く比較します。",
    "galpy": "軌道積分とポテンシャルモデルを備えた銀河力学ツールキットです。",
    "rebound": "惑星系や衝突実験に適した N 体重力シミュレーションです。",
    "reboundx": "REBOUND のシミュレーションに潮汐、スピン、相対論効果を追加します。",
    "yt": "天体物理やボリュームシミュレーションのデータを解析・可視化します。",
    "pyxirr": "IRR、XIRR、NPV など不規則なキャッシュフローの指標を計算します。",
    "python-sat": "SAT ブール充足可能性ソルバーとモデリングツール集です。",
    "python-solvespace": "点、線、円、アセンブリの幾何拘束を解きます。",
    "swiglpk": "GLPK の線形・混合整数計画ソルバーの Python バインディングです。",
    "optlang": "複数のソルバーを切り替えられる数理最適化モデリングの共通インターフェースです。",
    "mne": "EEG/MEG の脳波・脳磁信号を処理、可視化、解析します。",
    "freesasa": "タンパク質構造の溶媒接触表面積を計算します。",
    "soupsieve": "CSS セレクターで HTML 文書を照合・抽出します。",
    "demes": "集団遺伝学の人口統計モデルを記述、検証、変換します。",
    "pplpy": "凸多面体と線形制約の厳密な有理数演算を行います。",
    "jsonschema-specifications": "JSON Schema の公式メタスキーマと仕様データを提供します。",
    "tzdata": "zoneinfo にタイムゾーンデータを提供する IANA タイムゾーンデータベースです。",
    "setuptools": "Python プロジェクトのビルド、パッケージ化、インストールを行う中核ツールです。",
  };

  const ES_DESC = {
    "numpy": "Matrices multidimensionales y cálculo vectorizado, la base de la computación científica en Python.",
    "pandas": "Análisis y limpieza de datos tabulares mediante DataFrames, con potentes herramientas de indexación y agregación.",
    "xarray": "Matrices multidimensionales con etiquetas, ideales para datos climáticos y conjuntos científicos complejos.",
    "h5py": "Lectura y escritura de archivos HDF5 organizados de forma jerárquica para grandes volúmenes de datos.",
    "netcdf4": "Lectura y escritura de datos climáticos y oceánicos en formato NetCDF, habitual en ciencias de la Tierra.",
    "zarr": "Matrices comprimidas y divididas en fragmentos para almacenamiento a gran escala y acceso en paralelo.",
    "fastparquet": "Lectura y escritura rápida de archivos Parquet en columnas, ideal para análisis de datos eficientes.",
    "fsspec": "Interfaz unificada para acceder a sistemas de archivos locales, en memoria y remotos.",
    "smart-open": "Apertura de archivos locales y alojados en la nube mediante una única interfaz sencilla.",
    "numcodecs": "Códecs de compresión y filtros para matrices de estilo Zarr y datos científicos.",
    "pyshp": "Lectura y escritura de datos vectoriales geoespaciales en formato ESRI Shapefile.",
    "scipy": "Computación científica con optimización, integración, interpolación, estadística y álgebra lineal.",
    "sympy": "Matemáticas simbólicas para simplificar expresiones, resolver ecuaciones, cálculo y matrices.",
    "mpmath": "Aritmética de coma flotante con precisión arbitraria y evaluación de funciones especiales.",
    "networkx": "Análisis de grafos y redes: caminos, componentes conectados, centralidad y estructura.",
    "igraph": "Algoritmos de grafos de alto rendimiento y análisis de redes para grandes conjuntos de datos.",
    "pywavelets": "Transformadas wavelet para análisis de señales, procesamiento de imágenes y compresión.",
    "uncertainties": "Propagación automática de errores de medición e incertidumbre mediante variables con error.",
    "unyt": "Matrices de NumPy con unidades físicas y análisis dimensional para cálculos científicos rigurosos.",
    "gmpy2": "Enteros, racionales y operaciones de teoría de números con alta precisión y rendimiento.",
    "python-flint": "Teoría de números, polinomios y matrices con precisión arbitraria para cálculo matemático avanzado.",
    "nlopt": "Colección de algoritmos de optimización no lineal para problemas con o sin restricciones.",
    "cvxpy-base": "Modelado y resolución de problemas de optimización convexa con una sintaxis cercana a las matemáticas.",
    "autograd": "Diferenciación automática para código escrito al estilo NumPy, útil en optimización y aprendizaje automático.",
    "astropy": "Astronomía en Python: coordenadas, tiempos, unidades, tablas y lectura de archivos FITS.",
    "biopython": "Bioinformática para manejar secuencias, alineamientos, estructuras y formatos de datos biológicos.",
    "coolprop": "Base de datos de propiedades termofísicas y cálculos termodinámicos para fluidos y refrigerantes.",
    "matplotlib": "Creación de gráficos estáticos como líneas, barras y dispersión, con control detallado del estilo.",
    "bokeh": "Gráficos interactivos para el navegador y aplicaciones de visualización de datos conectadas.",
    "altair": "Gráficos estadísticos declarativos basados en Vega-Lite, con una API limpia y expresiva.",
    "svgwrite": "Generación de gráficos vectoriales y diagramas SVG directamente desde Python.",
    "wordcloud": "Creación de nubes de palabras a partir de texto para destacar términos por frecuencia.",
    "cartopy": "Proyecciones cartográficas y visualización de datos geográficos y científicos sobre mapas.",
    "contourpy": "Cálculo de líneas de contorno y contornos rellenos a partir de datos bidimensionales.",
    "fonttools": "Inspección, modificación y generación de archivos de fuentes tipográficas OpenType y TrueType.",
    "scikit-learn": "Aprendizaje automático clásico: clasificación, regresión, agrupación y evaluación de modelos.",
    "xgboost": "Árboles potenciados por gradiente, muy eficaces para modelar datos tabulares y competiciones.",
    "lightgbm": "Biblioteca eficiente de potenciación por gradiente con entrenamiento rápido en grandes conjuntos de datos.",
    "nltk": "Procesamiento de lenguaje natural con tokenización, etiquetado gramatical, análisis y corpus lingüístico.",
    "gensim": "Modelado de temas y entrenamiento de vectores de palabras para análisis de texto.",
    "river": "Aprendizaje automático en línea y por flujos, adecuado para datos que cambian con el tiempo.",
    "joblib": "Utilidades para computación paralela y persistencia de modelos de aprendizaje automático.",
    "threadpoolctl": "Control del número de hilos en los grupos de hilos BLAS subyacentes para ajustar el rendimiento.",
    "statsmodels": "Modelado estadístico, regresión, pruebas de hipótesis y análisis de series temporales.",
    "patsy": "Construcción de matrices de diseño mediante fórmulas estadísticas al estilo de R.",
    "beautifulsoup4": "Análisis de HTML y XML para extraer información y recorrer la estructura de páginas web.",
    "lxml": "Análisis de XML y HTML de alto rendimiento con XPath y transformaciones.",
    "pyyaml": "Lectura y escritura de archivos YAML de configuración y datos de forma segura y sencilla.",
    "ruamel-yaml": "Procesamiento de YAML que conserva comentarios, orden y formato del documento original.",
    "strictyaml": "Análisis seguro de YAML con validación mediante esquemas y mensajes de error claros.",
    "xlrd": "Lectura de libros de Excel antiguos en formato .xls con hojas y celdas.",
    "python-magic": "Identificación del tipo de archivo a partir de su contenido mediante firmas binarias.",
    "bleach": "Limpieza de HTML y eliminación de etiquetas y atributos potencialmente peligrosos.",
    "html5lib": "Análisis y serialización de documentos conforme a la especificación HTML5, tolerando HTML defectuoso.",
    "docutils": "Análisis de documentos reStructuredText y conversión a otros formatos de documentación.",
    "markupsafe": "Escapado de caracteres HTML especiales para generar plantillas web seguras en Python.",
    "pygments": "Resaltado de sintaxis y formateo de código para numerosos lenguajes de programación.",
    "pillow": "Procesamiento de imágenes: redimensionar, recortar, aplicar filtros y convertir formatos.",
    "pillow-heif": "Compatibilidad con imágenes HEIF y HEIC para abrirlas, editarlas y guardarlas con Pillow.",
    "opencv-python": "Visión por computadora: procesamiento de imágenes, detección de bordes, contornos y características.",
    "scikit-image": "Segmentación, filtrado y medición de imágenes con algoritmos de visión científica.",
    "imageio": "Interfaz unificada para leer y escribir imágenes y videos en múltiples formatos.",
    "colorspacious": "Conversión entre espacios de color y cálculo de diferencias de color perceptualmente uniformes.",
    "cmyt": "Esquemas de color científico y utilidades para crear y ajustar mapas de color.",
    "pyclipper": "Recorte y desplazamiento de polígonos, útil en geometría computacional y fabricación digital.",
    "pygame-ce": "Desarrollo de juegos 2D y aplicaciones multimedia con gráficos, sonido y entrada.",
    "pyxel": "Motor de juegos retro con estética de píxeles y una API sencilla para prototipos.",
    "shapely": "Creación, análisis y operaciones espaciales sobre objetos geométricos planos como puntos y polígonos.",
    "pyproj": "Transformación de coordenadas geográficas, proyecciones cartográficas y cálculos geodésicos precisos.",
    "fiona": "Lectura y escritura de fuentes de datos vectoriales como Shapefile, GeoJSON y GeoPackage.",
    "geopandas": "Análisis de datos espaciales con GeoDataFrames al estilo pandas y operaciones geométricas.",
    "xyzservices": "Catálogo de proveedores de mapas base, sus URL y metadatos para servicios de teselas.",
    "gsw": "Termodinámica del agua de mar y procesamiento de datos oceanográficos de temperatura y salinidad.",
    "cftime": "Fechas con calendarios no estándar para datos climáticos y de ciencias de la Tierra.",
    "requests": "Peticiones HTTP sencillas con sesiones, parámetros, cabeceras y análisis de respuestas.",
    "aiohttp": "Cliente y servidor HTTP asíncronos para aplicaciones y servicios web de alto rendimiento.",
    "urllib3": "Gestión de conexiones HTTP de bajo nivel, agrupación y reintentos para clientes robustos.",
    "pyodide-http": "Adaptación que permite usar bibliotecas como requests dentro de Pyodide en el navegador.",
    "pydantic": "Validación y serialización de datos basadas en anotaciones de tipo de Python.",
    "msgspec": "Serialización y validación de datos estructurados de alto rendimiento con tipos definidos.",
    "orjson": "Codificación y decodificación JSON muy rápidas, con soporte para tipos de fecha y binarios.",
    "simplejson": "Utilidades JSON ampliadas y compatibles con la biblioteca estándar, con opciones adicionales.",
    "msgpack": "Serialización binaria MessagePack compacta y rápida para intercambio de datos.",
    "jinja2": "Motor de plantillas para generar HTML, texto y archivos de configuración dinámicos.",
    "nh3": "Limpiador de HTML rápido y seguro que elimina contenido no permitido.",
    "jsonschema": "Validación de estructuras de datos mediante esquemas JSON estándar y mensajes claros.",
    "duckdb": "Base de datos OLAP integrada que permite consultar datos con SQL sin servidor.",
    "sqlalchemy": "Kit de SQL y ORM para interactuar con bases de datos desde Python de forma flexible.",
    "peewee": "ORM ligero y capa de acceso a bases de datos para proyectos pequeños y medianos.",
    "pyiceberg": "Lectura y escritura de tablas y catálogos Apache Iceberg para lagos de datos.",
    "rich": "Texto enriquecido para terminal, tablas, barras de progreso, paneles y registros.",
    "tqdm": "Barras de progreso para bucles y tareas largas con información visual inmediata.",
    "click": "Creación rápida de interfaces de línea de comandos con opciones y mensajes de ayuda.",
    "attrs": "Definiciones de clases concisas con validación, valores predeterminados y serialización.",
    "cachetools": "Estrategias de caché habituales y decoradores para acelerar cálculos repetidos.",
    "sortedcontainers": "Estructuras de datos como listas, diccionarios y conjuntos ordenados con operaciones rápidas.",
    "more-itertools": "Utilidades de iteración ampliadas más allá de las que ofrece itertools.",
    "bitarray": "Matrices de bits compactas y operaciones eficientes de manipulación de bits.",
    "cloudpickle": "Serialización de funciones, cierres y objetos interactivos para computación distribuida.",
    "regex": "Biblioteca de expresiones regulares más potente y compatible con el módulo re.",
    "pyparsing": "Construcción de analizadores de texto mediante gramáticas combinables y legibles.",
    "python-dateutil": "Análisis flexible de fechas y aritmética de fechas relativas en múltiples formatos.",
    "cryptography": "Criptografía moderna, certificados X.509 y primitivas de seguridad para aplicaciones.",
    "bcrypt": "Hash seguro de contraseñas con sal, diseñado para resistir ataques de fuerza bruta.",
    "pynacl": "Cifrado, firmas digitales e intercambio de claves basados en libsodium.",
    "zstandard": "Compresión y descompresión rápidas con el algoritmo Zstandard y distintos niveles.",
    "brotli": "Compresión y descompresión rápidas con el algoritmo Brotli para datos web y archivos.",
    "pytest": "Escritura y ejecución de pruebas unitarias con fixtures, parametrización y aserciones expresivas.",
    "pytest-asyncio": "Soporte de pruebas asíncronas con asyncio dentro del marco pytest.",
    "pytest-benchmark": "Medición y comparación del rendimiento del código mediante pruebas de referencia.",
    "coverage": "Medición de cobertura de líneas y ramas en suites de pruebas Python.",
    "mypy": "Comprobación estática de tipos en código Python anotado, con detección de errores.",
    "jedi": "Autocompletado de código, salto a definiciones y análisis estático en editores.",
    "libcst": "Árboles de sintaxis concreta para transformar código Python conservando el formato original.",
    "asttokens": "Asignación de posiciones y texto de origen precisos a los nodos del AST de Python.",
    "pyinstrument": "Perfilador estadístico de bajo coste que muestra dónde se consume el tiempo de ejecución.",
    "packaging": "Análisis y comparación de versiones y manipulación de especificadores de dependencias.",
    "cbor-diag": "Herramientas de diagnóstico y conversión para datos binarios en formato CBOR.",
    "xxhash": "Funciones hash no criptográficas extremadamente rápidas para sumas de verificación y particionado.",
    "mmh3": "Funciones hash MurmurHash3 para sumas de verificación y técnicas de hash consistente.",
    "newick": "Analiza y genera árboles filogenéticos en formato Newick.",
    "boost-histogram": "Histogramas multidimensionales de alto rendimiento con pesos y ejes flexibles.",
    "clarabel": "Solver de optimización convexa para programas lineales, cuadráticos y cónicos.",
    "pyerfa": "Rutinas astronómicas para tiempo, coordenadas, precesión y nutación.",
    "primecountpy": "Cálculo rápido de la función contadora de primos π(x) y valores relacionados.",
    "cycler": "Combina colores, estilos de línea y marcadores en estilos de dibujo cíclicos.",
    "kiwisolver": "Solver de restricciones para posicionar con precisión elementos y etiquetas de gráficos.",
    "pyheif": "Lee y escribe imágenes HEIF/HEIC para ampliar el soporte de Pillow.",
    "atomicwrites": "Escritura atómica de archivos para evitar corrupción si se interrumpe la operación.",
    "cramjam": "Códecs de compresión rápida como Snappy, LZ4 y Zstd.",
    "tomli": "Lectura de archivos de configuración TOML con API compatible con tomllib.",
    "tomli-w": "Escritura de diccionarios de Python como archivos de configuración TOML.",
    "certifi": "Paquete de certificados raíz de CA mantenido por Mozilla.",
    "charset-normalizer": "Detección automática de la codificación de texto a partir de bytes.",
    "idna": "Codificación y decodificación de nombres de dominio internacionalizados con IDNA.",
    "protobuf": "Definiciones de mensajes Protocol Buffers y serialización binaria eficiente.",
    "webencodings": "Gestiona etiquetas de codificación WHATWG y la búsqueda de decodificadores.",
    "munch": "Subclase de diccionario con acceso por atributos para configuraciones cómodas.",
    "prompt_toolkit": "Creación de líneas de comandos interactivas con autocompletado y avisos de entrada.",
    "pytz": "Base de datos histórica de zonas horarias y conversión de horas locales.",
    "termcolor": "Añade colores y estilos al texto de la terminal.",
    "texttable": "Genera tablas de texto plano alineadas y legibles.",
    "toolz": "Utilidades funcionales para iteración, composición y diccionarios.",
    "wcwidth": "Calcula el ancho de visualización de caracteres y cadenas en terminales.",
    "pycryptodome": "Kit autónomo de cifrados, hashes y utilidades aleatorias.",
    "logbook": "Registro flexible con niveles, manejadores y contexto.",
    "parso": "Analizador y utilidades de árbol de sintaxis para varias versiones de Python.",
    "six": "Capa de compatibilidad Python 2/3 y utilidades habituales.",
    "tblib": "Hace que las trazas sean serializables para transferir excepciones entre procesos.",
    "typing-extensions": "Reimplementación de nuevas funciones de tipado para versiones antiguas de Python.",
    "micropip": "Instala paquetes de Python puro desde PyPI bajo demanda dentro del navegador.",
    "ipython": "Consola interactiva con visualización enriquecida, autocompletado y comandos mágicos.",
    "traitlets": "Atributos de configuración tipados con validación y valores predeterminados para clases.",
    "cffi": "Llama a funciones y estructuras de C desde Python, con limitaciones en el navegador.",
    "pycparser": "Analiza código fuente C99 y genera un árbol de sintaxis abstracta.",
    "decorator": "Utilidades para decoradores que conservan firmas y simplifican el envoltorio.",
    "cytoolz": "Utilidades funcionales de toolz aceleradas con Cython.",
    "bitstring": "Lee, escribe, empaqueta y convierte datos binarios a nivel de bits.",
    "gdal": "Lee y escribe datos geoespaciales ráster y vectoriales en múltiples formatos.",
    "pysam": "Lee archivos de alineamiento y variantes genómicas como BAM, CRAM y VCF.",
    "tskit": "Almacena y analiza eficientemente secuencias de árboles de genética de poblaciones.",
    "msprime": "Simula historias de recombinación, mutación y migración en poblaciones.",
    "sourmash": "Compara genomas y metagenomas rápidamente mediante bocetos de k-mers.",
    "galpy": "Herramientas de dinámica galáctica con integración de órbitas y modelos de potencial.",
    "rebound": "Simulación gravitatoria de N cuerpos para sistemas planetarios y colisiones.",
    "reboundx": "Añade efectos de marea, espín y relatividad a las simulaciones de REBOUND.",
    "yt": "Analiza y visualiza datos de simulaciones astrofísicas y volumétricas.",
    "pyxirr": "Calcula IRR, XIRR, NPV y otras métricas de flujos de caja irregulares.",
    "python-sat": "Resolvedores de satisfacibilidad booleana SAT y herramientas de modelado.",
    "python-solvespace": "Resolución de restricciones geométricas para puntos, líneas, círculos y ensamblajes.",
    "swiglpk": "Enlaces de Python para el solver lineal y de enteros mixtos GLPK.",
    "optlang": "Interfaz unificada de modelado para optimización matemática con varios solvers.",
    "mne": "Procesa, visualiza y analiza señales cerebrales EEG y MEG.",
    "freesasa": "Calcula el área de superficie accesible al disolvente de estructuras proteicas.",
    "soupsieve": "Coincide y filtra documentos HTML con selectores CSS.",
    "demes": "Describe, valida y convierte modelos demográficos de genética de poblaciones.",
    "pplpy": "Aritmética racional exacta para poliedros convexos y restricciones lineales.",
    "jsonschema-specifications": "Proporciona los metasquemas oficiales y los datos de especificación de JSON Schema.",
    "tzdata": "Base de datos de zonas horarias IANA que alimenta a zoneinfo.",
    "setuptools": "Herramientas esenciales para construir, empaquetar e instalar proyectos de Python.",
  };

  for (const item of CATALOG) {
    if (ZH_TW_DESC[item.pkg]) {
      item.desc["zh-TW"] = ZH_TW_DESC[item.pkg];
    }
    if (JA_DESC[item.pkg]) {
      item.desc.ja = JA_DESC[item.pkg];
    }
    if (ES_DESC[item.pkg]) {
      item.desc.es = ES_DESC[item.pkg];
    }
  }

  const CATEGORIES = [
    { id: "data", key: "modules.categoryData" },
    { id: "math", key: "modules.categoryMath" },
    { id: "plot", key: "modules.categoryPlot" },
    { id: "ml", key: "modules.categoryMl" },
    { id: "files", key: "modules.categoryFiles" },
    { id: "image", key: "modules.categoryImage" },
    { id: "geo", key: "modules.categoryGeo" },
    { id: "web", key: "modules.categoryWeb" },
    { id: "database", key: "modules.categoryDatabase" },
    { id: "tools", key: "modules.categoryTools" },
    { id: "dev", key: "modules.categoryDev" },
  ];

  const i18n = window.ZzurvanaesI18n;
  const t = (key, params) => i18n.t(key, params);
  const state = {
    ready: false,
    loaded: new Set(),
    loading: new Set(),
    errors: new Map(),
    loadingSince: 0,
    query: "",
    category: "all",
  };
  let els = null;

  function describe(module) {
    const language =
      i18n && typeof i18n.getLanguage === "function"
        ? i18n.getLanguage()
        : "en";
    return (
      module.desc[language] ||
      module.desc.en ||
      module.desc["zh-CN"] ||
      ""
    );
  }

  function syncKernelState() {
    const api = window.Zzurvanaes;
    state.ready = Boolean(
      api && typeof api.isKernelReady === "function" && api.isKernelReady()
    );
    if (api && typeof api.getLoadedPackages === "function") {
      state.loaded = new Set(api.getLoadedPackages());
    }
  }

  function stateOf(module) {
    if (state.loading.has(module.pkg)) return "loading";
    if (state.loaded.has(module.pkg)) return "loaded";
    if (state.errors.has(module.pkg)) return "error";
    return "idle";
  }

  function stateLabel(status) {
    if (status === "loading") return t("modules.stateLoading");
    if (status === "loaded") return t("modules.stateLoaded");
    if (status === "error") return t("modules.stateError");
    return t("modules.stateNotLoaded");
  }

  function buttonLabel(status) {
    if (status === "loading") return t("modules.loadingButton");
    if (status === "loaded") return t("modules.loadedButton");
    if (status === "error") return t("modules.retry");
    return t("modules.load");
  }

  function filteredCatalog() {
    return CATALOG.filter((module) => {
      if (state.category !== "all" && module.category !== state.category) {
        return false;
      }
      if (!state.query) return true;
      return [
        module.pkg,
        module.usage,
        module.desc["zh-CN"],
        module.desc["zh-TW"],
        module.desc.ja,
        module.desc.es,
        module.desc.en,
      ].some((value) =>
        String(value).toLocaleLowerCase().includes(state.query)
      );
    });
  }

  function loadModule(module) {
    if (state.loaded.has(module.pkg) || state.loading.size) return;
    state.errors.delete(module.pkg);

    const api = window.Zzurvanaes;
    const started = Boolean(
      api &&
        typeof api.loadPackages === "function" &&
        api.loadPackages([module.pkg])
    );
    if (!started) {
      state.errors.set(
        module.pkg,
        t(state.ready ? "modules.loadFailed" : "modules.notReady")
      );
      render();
      return;
    }

    state.loading.add(module.pkg);
    if (!state.loadingSince) state.loadingSince = Date.now();
    render();
  }

  function buildGroup(category, modules) {
    const visible = modules.filter((item) => item.category === category.id);
    if (!visible.length) return null;

    const section = document.createElement("section");
    section.className = "modules-group";

    const heading = document.createElement("h3");
    heading.textContent = t(category.key);
    section.append(heading);

    visible.forEach((module) => {
      const status = stateOf(module);
      const row = document.createElement("div");
      row.className = "module-row";
      row.dataset.package = module.pkg;

      const main = document.createElement("div");
      main.className = "module-main";

      const title = document.createElement("div");
      title.className = "module-title";

      const name = document.createElement("code");
      name.className = "module-name";
      name.textContent = module.pkg;
      title.append(name);

      const usage = document.createElement("span");
      usage.className = "module-import";
      usage.textContent = module.usage;
      title.append(usage);

      const desc = document.createElement("p");
      desc.className = "module-desc";
      desc.textContent = describe(module);

      main.append(title, desc);

      const side = document.createElement("div");
      side.className = "module-side";

      const badge = document.createElement("span");
      badge.className = "module-state " + status;
      badge.textContent = stateLabel(status);
      side.append(badge);

      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn ghost mini module-load";
      button.textContent = buttonLabel(status);
      const busy = state.loading.size > 0;
      button.disabled =
        !state.ready ||
        busy ||
        status === "loaded" ||
        status === "loading";
      if (!state.ready) {
        button.title = t("modules.kernelLoading");
      } else if (busy && status !== "loading") {
        button.title = t("modules.waitLoading");
      }
      button.addEventListener("click", () => loadModule(module));
      side.append(button);

      row.append(main, side);

      if (state.errors.has(module.pkg)) {
        const error = document.createElement("p");
        error.className = "module-error";
        error.textContent = t("modules.errorDetail", {
          detail: state.errors.get(module.pkg),
        });
        row.append(error);
      }

      section.append(row);
    });

    return section;
  }

  function updateStatus() {
    if (!els) return;
    if (!state.ready) {
      els.status.textContent = t("modules.kernelLoading");
      return;
    }
    if (state.loading.size) {
      const pkg = [...state.loading][0];
      const seconds = state.loadingSince
        ? Math.max(0, Math.floor((Date.now() - state.loadingSince) / 1000))
        : 0;
      els.status.textContent = t("modules.loadingStatus", {
        package: pkg,
        seconds,
      });
      return;
    }
    const loaded = CATALOG.filter((item) => state.loaded.has(item.pkg)).length;
    const parts = [
      t("modules.statusCount", { loaded, total: CATALOG.length }),
    ];
    if (state.query || state.category !== "all") {
      parts.push(
        t("modules.filterCount", {
          shown: filteredCatalog().length,
          total: CATALOG.length,
        })
      );
    }
    els.status.textContent = parts.join(" · ");
  }

  function populateCategories() {
    if (!els) return;
    const selected = els.category.value || state.category;
    els.category.replaceChildren();

    const all = document.createElement("option");
    all.value = "all";
    all.textContent = t("modules.categoryAll");
    els.category.append(all);

    CATEGORIES.forEach((category) => {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = t(category.key);
      els.category.append(option);
    });

    const available = [...els.category.options].some(
      (option) => option.value === selected
    );
    els.category.value = available ? selected : "all";
    state.category = els.category.value;
  }

  function render() {
    if (!els) return;
    const scrollTop = els.list.scrollTop;
    els.list.replaceChildren();

    const visible = filteredCatalog();
    CATEGORIES.forEach((category) => {
      const group = buildGroup(category, visible);
      if (group) els.list.append(group);
    });

    els.empty.hidden = visible.length > 0;
    updateStatus();
    els.list.scrollTop = scrollTop;
  }

  function openDialog() {
    if (!els) return;
    syncKernelState();
    render();
    if (!els.dialog.open) els.dialog.showModal();
  }

  function bind() {
    const dialog = document.getElementById("modules-dialog");
    const list = document.getElementById("modules-list");
    const status = document.getElementById("modules-status");
    const refresh = document.getElementById("modules-refresh");
    const search = document.getElementById("modules-search");
    const category = document.getElementById("modules-category");
    const empty = document.getElementById("modules-empty");
    if (
      !dialog ||
      !list ||
      !status ||
      !refresh ||
      !search ||
      !category ||
      !empty
    ) {
      return;
    }

    els = { dialog, list, status, refresh, search, category, empty };
    populateCategories();
    syncKernelState();
    render();

    window.setInterval(() => {
      if (els && els.dialog.open && state.loading.size) updateStatus();
    }, 1000);

    document.querySelectorAll("[data-modules-open]").forEach((button) => {
      button.addEventListener("click", openDialog);
    });

    search.addEventListener("input", () => {
      state.query = search.value.trim().toLocaleLowerCase();
      render();
    });

    category.addEventListener("change", () => {
      state.category = category.value;
      render();
    });

    refresh.addEventListener("click", () => {
      syncKernelState();
      render();
    });

    dialog.querySelectorAll('[data-close="modules-dialog"]').forEach((button) => {
      button.addEventListener("click", () => {
        if (dialog.open) dialog.close();
      });
    });

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    document.addEventListener("zz:kernelstatus", (event) => {
      const detail = event.detail || {};
      if (detail.state === "loading" || detail.state === "error") {
        state.ready = false;
        state.loaded.clear();
        state.loading.clear();
        state.loadingSince = 0;
        state.errors.clear();
      } else if (detail.state === "ready") {
        state.ready = true;
        syncKernelState();
        state.loading.clear();
        state.loadingSince = 0;
      }
      render();
    });

    document.addEventListener("zz:packages", (event) => {
      const loaded = (event.detail && event.detail.loaded) || [];
      state.loaded = new Set(loaded);
      state.loading.clear();
      state.loadingSince = 0;
      render();
    });

    document.addEventListener("zz:package", (event) => {
      const detail = event.detail || {};
      if (!detail.package) return;
      if (detail.status === "loading") {
        if (!state.loading.size) state.loadingSince = Date.now();
        state.loading.add(detail.package);
        state.errors.delete(detail.package);
      } else if (detail.status === "ready") {
        state.loading.delete(detail.package);
        if (!state.loading.size) state.loadingSince = 0;
        state.loaded.add(detail.package);
        state.errors.delete(detail.package);
      } else if (detail.status === "error") {
        state.loading.delete(detail.package);
        if (!state.loading.size) state.loadingSince = 0;
        state.errors.set(
          detail.package,
          detail.message || t("modules.stateError")
        );
      }
      render();
    });

    document.addEventListener("zz:languagechange", () => {
      populateCategories();
      render();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }

  window.ZzurvanaesModules = {
    CATALOG: CATALOG.map((item) => ({ ...item })),
    getState() {
      return {
        ready: state.ready,
        loaded: [...state.loaded],
        loading: [...state.loading],
        errors: Object.fromEntries(state.errors),
        filters: { query: state.query, category: state.category },
        visible: filteredCatalog().map((item) => item.pkg),
      };
    },
  };
})();
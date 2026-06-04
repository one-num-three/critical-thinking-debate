// LLM API 交互模块
// 负责组装 HTTP 请求，与 OpenAI 兼容格式的 API 进行通信，并提供 JSON 提取与解析的辅助工具。

/**
 * 发送请求至 OpenAI 兼容 API
 * @param {Array} messages - 消息列表 [{ role: 'system', content: '...' }, { role: 'user', content: '...' }]
 * @param {object} config - 角色 API 配置 { apiKey, baseUrl, model }
 * @param {boolean} jsonMode - 是否要求 JSON 输出
 * @returns {Promise<string>} API 返回的文本内容
 */
async function callLLM(messages, config, jsonMode = false) {
    if (!config || !config.apiKey) {
        throw new Error("API Key 未配置，请先在设置中填写！");
    }

    const baseUrl = config.baseUrl.replace(/\/$/, ""); // 移除末尾斜杠
    const url = `${baseUrl}/chat/completions`;

    const headers = {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${config.apiKey}`
    };

    const body = {
        model: config.model,
        messages: messages
    };

    // deepseek-reasoner (R1) 不支持 temperature 参数，会报 400 错误
    if (config.model !== 'deepseek-reasoner') {
        body.temperature = 0.7;
    }

    // 如果开启了 JSON 模式，指定 response_format
    if (jsonMode) {
        body.response_format = { type: "json_object" };
    }

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: headers,
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            const errMsg = errData.error?.message || `HTTP 错误 ${response.status}`;
            throw new Error(errMsg);
        }

        const data = await response.json();
        if (!data.choices || data.choices.length === 0) {
            throw new Error("API 返回了空的选择列表");
        }

        return data.choices[0].message.content;
    } catch (error) {
        console.error("LLM API 调用失败:", error);
        throw error;
    }
}

/**
 * 健壮的 JSON 解析器，自动剥离 LLM 可能添加的 Markdown 标记
 * @param {string} rawText 
 * @returns {object} 解析后的对象
 */
function parseCleanJSON(rawText) {
    let cleanText = rawText.trim();
    
    // 移除 ```json ... ``` 包裹
    if (cleanText.startsWith("```json")) {
        cleanText = cleanText.substring(7);
    } else if (cleanText.startsWith("```")) {
        cleanText = cleanText.substring(3);
    }
    
    if (cleanText.endsWith("```")) {
        cleanText = cleanText.substring(0, cleanText.length - 3);
    }
    
    cleanText = cleanText.trim();
    
    try {
        return JSON.parse(cleanText);
    } catch (e) {
        console.warn("直接 JSON.parse 失败，尝试正则表达式提取:", e);
        // 尝试用正则匹配最外层的 { ... }
        const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            try {
                return JSON.parse(jsonMatch[0]);
            } catch (innerErr) {
                throw new Error("无法从响应中解析出有效的 JSON 数据。原文内容为：\n" + rawText);
            }
        }
        throw new Error("无法从响应中解析出有效的 JSON 数据。原文内容为：\n" + rawText);
    }
}

/**
 * 测试 API 配置连通性
 * @param {object} config - { apiKey, baseUrl, model }
 * @returns {Promise<string>}
 */
async function testConnection(config) {
    const messages = [{ role: "user", content: "请用中文回复三个字：连接成功" }];
    // 直接复用 callLLM
    return callLLM(messages, config);
}

/**
 * 使用 Tavily Search API 检索网络
 * @param {string} query - 检索关键词
 * @param {object} config - { key }
 * @returns {Promise<Array>} 返回结果数组 [{title, url, content}]
 */
async function searchWeb(query, config) {
    if (!config || !config.key) {
        throw new Error("Tavily API Key 未配置，请先在设置中填写！");
    }

    const url = "https://api.tavily.com/search";
    const headers = {
        "Content-Type": "application/json"
    };

    const body = {
        api_key: config.key,
        query: query,
        search_depth: "basic",
        max_results: 3
    };

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: headers,
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            const errMsg = errData.error?.message || `HTTP 错误 ${response.status}`;
            throw new Error(errMsg);
        }

        const data = await response.json();
        return data.results || [];
    } catch (error) {
        console.error("Tavily API 检索失败:", error);
        throw error;
    }
}

/**
 * 测试 Tavily 检索连通性
 * @param {object} config - { key }
 * @returns {Promise<boolean>}
 */
async function testSearchConnection(config) {
    const results = await searchWeb("Hello", config);
    return results.length >= 0;
}

window.DebateLLM = {
    callLLM,
    parseCleanJSON,
    testConnection,
    searchWeb,
    testSearchConnection
};

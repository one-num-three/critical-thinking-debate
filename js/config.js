// API 与模型配置管理模块
// 提供统一的模型预设池（Model Pool），并支持辩论角色从池中进行选择。

const PRESETS_KEY = 'debate_model_presets';
const ROLE_ASSIGNMENT_KEY = 'debate_role_assignments';

// 初始默认模型预设
const DEFAULT_PRESETS = [
    {
        id: 'deepseek-chat',
        name: 'DeepSeek Chat',
        baseUrl: 'https://api.deepseek.com',
        apiKey: 'sk-19269914fab2428c8103bf8f835848dd',
        model: 'deepseek-chat'
    },
    {
        id: 'deepseek-reasoner',
        name: 'DeepSeek Reasoner',
        baseUrl: 'https://api.deepseek.com',
        apiKey: 'sk-19269914fab2428c8103bf8f835848dd',
        model: 'deepseek-reasoner'
    },
    {
        id: 'openai-gpt-4o',
        name: 'OpenAI GPT-4o',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: '',
        model: 'gpt-4o'
    },
    {
        id: 'openai-gpt-4o-mini',
        name: 'OpenAI GPT-4o-mini',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: '',
        model: 'gpt-4o-mini'
    },
    {
        id: 'openai-gpt-4-turbo',
        name: 'OpenAI GPT-4 Turbo',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: '',
        model: 'gpt-4-turbo'
    }
];

// 默认的角色分配
const DEFAULT_ASSIGNMENTS = {
    splitter: 'deepseek-chat',
    pro: 'deepseek-chat',
    con: 'deepseek-chat',
    neutral: 'deepseek-chat'
};

/**
 * 获取所有的模型预设
 */
function getPresets() {
    const saved = localStorage.getItem(PRESETS_KEY);
    if (!saved) {
        // 如果本地没有，初始化默认配置并保存
        savePresets(DEFAULT_PRESETS);
        return DEFAULT_PRESETS;
    }
    let presets = JSON.parse(saved);
    
    // 确保 deepseek-chat 和 deepseek-reasoner 在 presets 中 (如果用户之前已有缓存则补充并置顶)
    const hasDeepSeekChat = presets.some(p => p.id === 'deepseek-chat');
    const hasDeepSeekReasoner = presets.some(p => p.id === 'deepseek-reasoner');
    
    let updated = false;
    
    if (!hasDeepSeekReasoner) {
        presets.unshift({
            id: 'deepseek-reasoner',
            name: 'DeepSeek Reasoner',
            baseUrl: 'https://api.deepseek.com',
            apiKey: 'sk-19269914fab2428c8103bf8f835848dd',
            model: 'deepseek-reasoner'
        });
        updated = true;
    }
    
    if (!hasDeepSeekChat) {
        presets.unshift({
            id: 'deepseek-chat',
            name: 'DeepSeek Chat',
            baseUrl: 'https://api.deepseek.com',
            apiKey: 'sk-19269914fab2428c8103bf8f835848dd',
            model: 'deepseek-chat'
        });
        updated = true;
    }
    
    // 如果缓存中的 DeepSeek 密钥为空，则自动用硬编码填补以方便演示
    presets.forEach(p => {
        if (!p.apiKey) {
            const def = DEFAULT_PRESETS.find(dp => dp.id === p.id);
            if (def && def.apiKey) {
                p.apiKey = def.apiKey;
                updated = true;
            }
        }
    });
    
    if (updated) {
        savePresets(presets);
    }
    
    return presets;
}

/**
 * 保存所有的模型预设
 */
function savePresets(presets) {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
}

/**
 * 获取角色分配表
 */
function getRoleAssignments() {
    const saved = localStorage.getItem(ROLE_ASSIGNMENT_KEY);
    return saved ? JSON.parse(saved) : { ...DEFAULT_ASSIGNMENTS };
}

/**
 * 保存角色分配
 */
function saveRoleAssignments(assignments) {
    localStorage.setItem(ROLE_ASSIGNMENT_KEY, JSON.stringify(assignments));
}

/**
 * 获取某个角色分配的具体 API 配置
 * @param {string} role - 'splitter', 'pro', 'con', 'neutral'
 * @returns {object|null} API 配置 { apiKey, baseUrl, model }
 */
function getApiConfigForRole(role) {
    const assignments = getRoleAssignments();
    const presetId = assignments[role];
    if (!presetId) return null;

    const presets = getPresets();
    const preset = presets.find(p => p.id === presetId);
    return preset || null;
}

/**
 * 添加或更新一个模型预设
 * @param {object} preset - { id, name, baseUrl, apiKey, model }
 */
function addOrUpdatePreset(preset) {
    const presets = getPresets();
    const index = presets.findIndex(p => p.id === preset.id);
    if (index >= 0) {
        presets[index] = preset;
    } else {
        presets.push(preset);
    }
    savePresets(presets);
}

/**
 * 删除一个模型预设
 * @param {string} id 
 */
function deletePreset(id) {
    let presets = getPresets();
    presets = presets.filter(p => p.id !== id);
    savePresets(presets);

    // 检查是否有角色绑定了被删除的预设，重置为全局第一个
    const assignments = getRoleAssignments();
    let changed = false;
    for (const role in assignments) {
        if (assignments[role] === id) {
            assignments[role] = presets.length > 0 ? presets[0].id : '';
            changed = true;
        }
    }
    if (changed) {
        saveRoleAssignments(assignments);
    }
}

const SEARCH_CONFIG_KEY = 'debate_search_config';

/**
 * 获取搜索配置
 */
function getSearchConfig() {
    const saved = localStorage.getItem(SEARCH_CONFIG_KEY);
    let config = saved ? JSON.parse(saved) : null;
    const defaultKey = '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';
    
    if (!config) {
        return {
            enabled: true,
            key: defaultKey
        };
    }
    
    // 如果缓存中的 Tavily key 为空，自动填补并开启，方便演示
    if (!config.key) {
        config.key = defaultKey;
        config.enabled = true;
        saveSearchConfig(config);
    }
    
    return config;
}

/**
 * 保存搜索配置
 */
function saveSearchConfig(config) {
    localStorage.setItem(SEARCH_CONFIG_KEY, JSON.stringify(config));
}

/**
 * 检查指定角色的配置是否可用
 */
function isRoleConfigValid(role) {
    const config = getApiConfigForRole(role);
    return !!(config && config.apiKey && config.baseUrl && config.model);
}

window.DebateConfig = {
    getPresets,
    savePresets,
    getRoleAssignments,
    saveRoleAssignments,
    getApiConfigForRole,
    addOrUpdatePreset,
    deletePreset,
    isRoleConfigValid,
    getSearchConfig,
    saveSearchConfig
};

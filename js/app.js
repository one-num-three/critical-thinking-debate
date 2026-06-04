// 核心逻辑与状态控制器 (State Machine)
document.addEventListener("DOMContentLoaded", () => {
    // 状态管理
    const state = {
        status: 'INIT', // 'INIT', 'DECONSTRUCTING', 'DECONSTRUCTED', 'DEBATING', 'PAUSED', 'NEUTRAL_QUESTIONING', 'RESPONDING_TO_NEUTRAL', 'JUDGING', 'FINISHED'
        topic: '',
        proTitle: '',
        proStance: '',
        conTitle: '',
        conStance: '',
        rounds: [], // 存储每轮发言: [{ sender: 'pro'|'con'|'neutral', content: '', roleName: '' }]
        maxRounds: 5,
        currentRound: 1,
        currentSpeaker: 'pro', // 'pro' 或 'con'
        isPaused: false,
        questions: null, // { question_to_pro: '', question_to_con: '' }
        proAnswer: '',
        conAnswer: '',
        judgment: null // { winner: 'pro'|'con', winning_reason: '', neutral_summary: '' }
    };

    // UI 元素缓存
    const els = {
        // 设置面板
        apiToggleBtn: document.getElementById("api-toggle-btn"),
        apiPanel: document.getElementById("api-panel"),

        // 输入面板
        topicInput: document.getElementById("topic-input"),
        deconstructBtn: document.getElementById("deconstruct-btn"),
        deconstructStatus: document.getElementById("deconstruct-status"),
        setupPanel: document.getElementById("setup-panel"),
        debateStancesPanel: document.getElementById("debate-stances-panel"),
        proStanceTitle: document.getElementById("pro-stance-title"),
        proStanceText: document.getElementById("pro-stance-text"),
        conStanceTitle: document.getElementById("con-stance-title"),
        conStanceText: document.getElementById("con-stance-text"),
        startDebateBtn: document.getElementById("start-debate-btn"),

        // 竞技场面板
        arenaPanel: document.getElementById("arena-panel"),
        arenaTopicTitle: document.getElementById("arena-topic-title"),
        proArenaName: document.getElementById("pro-arena-name"),
        proArenaModel: document.getElementById("pro-arena-model"),
        conArenaName: document.getElementById("con-arena-name"),
        conArenaModel: document.getElementById("con-arena-model"),
        roundBadge: document.getElementById("round-badge"),
        debateTimeline: document.getElementById("debate-timeline"),
        playPauseBtn: document.getElementById("play-pause-btn"),
        stepBtn: document.getElementById("step-btn"),
        resetBtn: document.getElementById("reset-btn"),

        // 裁判提问与总结面板
        neutralSection: document.getElementById("neutral-section"),
        neutralQuestionCard: document.getElementById("neutral-question-card"),
        neutralQuestionPro: document.getElementById("question-pro-text"),
        neutralQuestionCon: document.getElementById("question-con-text"),
        answersCard: document.getElementById("answers-card"),
        answerProText: document.getElementById("answer-pro-text"),
        answerConText: document.getElementById("answer-con-text"),
        judgmentCard: document.getElementById("judgment-card"),
        decisionReminderBanner: document.getElementById("decision-reminder-banner"),
        proAnalysisText: document.getElementById("pro-analysis-text"),
        conAnalysisText: document.getElementById("con-analysis-text"),
        cognitiveBiasesText: document.getElementById("cognitive-biases-text"),
        thinkingQualityText: document.getElementById("thinking-quality-text"),
        missedDimensionsText: document.getElementById("missed-dimensions-text"),
        suggestionsText: document.getElementById("suggestions-text"),
        summaryText: document.getElementById("summary-text")
    };

    // 1. 初始化设置面板
    function initSettings() {
        const presetId = document.getElementById("preset-id");
        const presetName = document.getElementById("preset-name");
        const presetUrl = document.getElementById("preset-url");
        const presetKey = document.getElementById("preset-key");
        const presetModel = document.getElementById("preset-model");
        const btnSavePreset = document.getElementById("btn-save-preset");
        const btnClearPreset = document.getElementById("btn-clear-preset");
        const presetsListContainer = document.getElementById("presets-list-container");
        
        const assignSelects = {
            splitter: document.getElementById("assign-splitter"),
            pro: document.getElementById("assign-pro"),
            con: document.getElementById("assign-con"),
            neutral: document.getElementById("assign-neutral")
        };

        // 渲染预设列表和角色分配下拉框
        function renderPresets() {
            const presets = DebateConfig.getPresets();
            const assignments = DebateConfig.getRoleAssignments();

            // 1. 渲染列表
            if (presets.length === 0) {
                presetsListContainer.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; padding: 10px; text-align: center;">暂无保存的模型预设，请在上方添加。</div>';
            } else {
                presetsListContainer.innerHTML = presets.map(p => `
                    <div class="preset-item">
                        <div class="preset-item-info">
                            <strong class="preset-item-name">${p.name}</strong> 
                            <span class="preset-item-model">(${p.model})</span>
                            <div class="preset-item-url">${p.baseUrl}</div>
                        </div>
                        <div class="preset-item-actions">
                            <span id="test-status-${p.id}" class="test-status-badge"></span>
                            <button class="btn btn-sm" onclick="editPreset('${p.id}')">编辑</button>
                            <button class="btn btn-primary btn-sm" style="box-shadow: none;" onclick="testPresetConnection('${p.id}')">测试</button>
                            <button class="btn btn-danger btn-sm" onclick="deletePresetClick('${p.id}')">删除</button>
                        </div>
                    </div>
                `).join('');
            }

            // 2. 渲染分配选择器
            const roles = ['splitter', 'pro', 'con', 'neutral'];
            roles.forEach(role => {
                const select = assignSelects[role];
                if (!select) return;
                
                const currentVal = assignments[role];
                
                select.innerHTML = presets.map(p => `
                    <option value="${p.id}" ${p.id === currentVal ? 'selected' : ''}>${p.name} (${p.model})</option>
                `).join('');
                
                if (presets.length === 0) {
                    select.innerHTML = '<option value="">-- 请先配置模型预设 --</option>';
                }
            });
        }

        // 保存/添加模型预设
        btnSavePreset.addEventListener("click", () => {
            const name = presetName.value.trim();
            const baseUrl = presetUrl.value.trim() || 'https://api.openai.com/v1';
            const apiKey = presetKey.value.trim();
            const model = presetModel.value.trim();
            let id = presetId.value;

            if (!name || !model) {
                alert("预设名称和模型名称为必填项！");
                return;
            }

            if (!id) {
                id = 'preset_' + Date.now();
            }

            DebateConfig.addOrUpdatePreset({ id, name, baseUrl, apiKey, model });
            clearPresetForm();
            renderPresets();
            alert("模型预设已保存！");
        });

        // 清空输入框
        btnClearPreset.addEventListener("click", clearPresetForm);

        function clearPresetForm() {
            presetId.value = '';
            presetName.value = '';
            presetUrl.value = '';
            presetKey.value = '';
            presetModel.value = '';
            btnSavePreset.innerText = '💾 保存/添加预设';
        }

        // 挂载到全局方便 inline onclick 调用
        window.editPreset = (id) => {
            const presets = DebateConfig.getPresets();
            const p = presets.find(item => item.id === id);
            if (p) {
                presetId.value = p.id;
                presetName.value = p.name;
                presetUrl.value = p.baseUrl;
                presetKey.value = p.apiKey;
                presetModel.value = p.model;
                btnSavePreset.innerText = '💾 更新预设';
                presetName.focus();
            }
        };

        window.deletePresetClick = (id) => {
            if (confirm("确定要删除此模型预设吗？相关的辩论角色绑定将被自动重置。")) {
                DebateConfig.deletePreset(id);
                renderPresets();
            }
        };

        window.testPresetConnection = async (id) => {
            const presets = DebateConfig.getPresets();
            const p = presets.find(item => item.id === id);
            if (!p) return;

            const statusSpan = document.getElementById(`test-status-${id}`);
            statusSpan.style.color = 'var(--text-secondary)';
            statusSpan.innerText = '测试中...';

            try {
                await DebateLLM.testConnection(p);
                statusSpan.style.color = '#34d399';
                statusSpan.innerText = '连接成功';
            } catch (err) {
                statusSpan.style.color = '#f87171';
                statusSpan.innerText = `失败: ${err.message.substring(0, 15)}`;
                console.error(err);
            }
        };

        // 下拉选择变动时自动保存
        Object.keys(assignSelects).forEach(role => {
            const select = assignSelects[role];
            if (!select) return;
            select.addEventListener("change", () => {
                const assignments = DebateConfig.getRoleAssignments();
                assignments[role] = select.value;
                DebateConfig.saveRoleAssignments(assignments);
            });
        });

        // 绑定搜索设置与事件
        const searchEnabledCheckbox = document.getElementById("search-enabled");
        const searchSettingsDetails = document.getElementById("search-settings-details");
        const searchKeyInput = document.getElementById("search-key");
        const btnTestSearch = document.getElementById("btn-test-search");
        const searchTestStatus = document.getElementById("search-test-status");

        const searchConfig = DebateConfig.getSearchConfig();
        searchEnabledCheckbox.checked = searchConfig.enabled;
        searchKeyInput.value = searchConfig.key || '';
        
        if (searchConfig.enabled) {
            searchSettingsDetails.classList.remove("hidden");
        } else {
            searchSettingsDetails.classList.add("hidden");
        }

        searchEnabledCheckbox.addEventListener("change", () => {
            const enabled = searchEnabledCheckbox.checked;
            if (enabled) {
                searchSettingsDetails.classList.remove("hidden");
            } else {
                searchSettingsDetails.classList.add("hidden");
            }
            const currentConfig = DebateConfig.getSearchConfig();
            currentConfig.enabled = enabled;
            DebateConfig.saveSearchConfig(currentConfig);
        });

        searchKeyInput.addEventListener("input", () => {
            const currentConfig = DebateConfig.getSearchConfig();
            currentConfig.key = searchKeyInput.value.trim();
            DebateConfig.saveSearchConfig(currentConfig);
        });

        btnTestSearch.addEventListener("click", async () => {
            const key = searchKeyInput.value.trim();
            if (!key) {
                alert("请输入 Tavily API Key 再进行测试！");
                return;
            }
            searchTestStatus.style.color = 'var(--text-secondary)';
            searchTestStatus.innerText = '测试中...';
            try {
                const ok = await DebateLLM.testSearchConnection({ key });
                if (ok) {
                    searchTestStatus.style.color = '#34d399';
                    searchTestStatus.innerText = '连接成功';
                } else {
                    searchTestStatus.style.color = '#f87171';
                    searchTestStatus.innerText = '连接失败：返回空结果';
                }
            } catch (err) {
                searchTestStatus.style.color = '#f87171';
                searchTestStatus.innerText = `失败: ${err.message.substring(0, 20)}`;
                console.error(err);
            }
        });

        // 设置面板开关
        els.apiToggleBtn.addEventListener("click", () => {
            renderPresets();
            els.apiPanel.classList.toggle("hidden");
        });

        // 页面初始化时渲染一次
        renderPresets();

        // --- 提示词模板配置页签交互逻辑 ---
        const tabApi = document.getElementById("settings-tab-api");
        const tabPrompts = document.getElementById("settings-tab-prompts");
        const apiContent = document.getElementById("settings-api-content");
        const promptsContent = document.getElementById("settings-prompts-content");

        const promptRoleSelect = document.getElementById("prompt-role-select");
        const promptVarsTip = document.getElementById("prompt-vars-tip");
        const promptSystemGroup = document.getElementById("prompt-system-group");
        const promptSystemInput = document.getElementById("prompt-system-input");
        const promptUserGroup = document.getElementById("prompt-user-group");
        const promptUserInput = document.getElementById("prompt-user-input");
        const btnResetPrompt = document.getElementById("btn-reset-prompt");
        const btnSavePrompt = document.getElementById("btn-save-prompt");

        // 角色对应的可用变量配置
        const roleVariables = {
            splitter: [
                { name: "{{topic}}", desc: "用户输入的完整辩论论题" }
            ],
            pro: [
                { name: "{{topic}}", desc: "辩论的完整论题" },
                { name: "{{pro_stance}}", desc: "正方的核心立论及论点大纲" },
                { name: "{{con_stance}}", desc: "反方的核心立论及论点大纲" }
            ],
            con: [
                { name: "{{topic}}", desc: "辩论的完整论题" },
                { name: "{{pro_stance}}", desc: "正方的核心立论及论点大纲" },
                { name: "{{con_stance}}", desc: "反方的核心立论及论点大纲" }
            ],
            neutralQuestioner: [
                { name: "{{history}}", desc: "正反双方经过多轮交锋的完整辩论对话记录" }
            ],
            neutralJudge: [
                { name: "{{history}}", desc: "正反双方多轮交锋的完整辩论对话记录" },
                { name: "{{pro_answer}}", desc: "正方针对裁判犀利提问做出的答辩陈词" },
                { name: "{{con_answer}}", desc: "反方针对裁判犀利提问做出的答辩陈词" }
            ],
            searchQueryExtractor: [
                { name: "{{topic}}", desc: "辩论的完整论题" },
                { name: "{{role_name}}", desc: "当前准备发言的角色名称（如正方/反方的立场简称）" },
                { name: "{{last_round}}", desc: "对手上一轮发表的发言内容（第一轮时为空）" }
            ]
        };

        // 页签切换
        tabApi.addEventListener("click", () => {
            tabApi.classList.add("active");
            tabPrompts.classList.remove("active");
            apiContent.classList.remove("hidden");
            promptsContent.classList.add("hidden");
        });

        tabPrompts.addEventListener("click", () => {
            tabPrompts.classList.add("active");
            tabApi.classList.remove("active");
            promptsContent.classList.remove("hidden");
            apiContent.classList.add("hidden");
            loadActiveRolePrompt();
        });

        // 载入选定角色的提示词
        function loadActiveRolePrompt() {
            const role = promptRoleSelect.value;
            const prompts = DebatePrompts.getPrompts();
            const rolePrompt = prompts[role];
            
            if (!rolePrompt) return;

            // 填充 system prompt
            promptSystemInput.value = rolePrompt.system || "";
            
            // 填充 user prompt (如果有的话)
            if (rolePrompt.hasOwnProperty("user")) {
                promptUserGroup.classList.remove("hidden");
                promptUserInput.value = rolePrompt.user || "";
            } else {
                promptUserGroup.classList.add("hidden");
                promptUserInput.value = "";
            }

            // 渲染可用变量提示
            const variables = roleVariables[role] || [];
            if (variables.length > 0) {
                promptVarsTip.innerHTML = `
                    <div class="prompt-variable-tip-box">
                        <h5>💡 可用参数变量（运行时系统会自动替换成真实数据）：</h5>
                        <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 6px;">
                            ${variables.map(v => `<div><span class="prompt-variable-tag">${v.name}</span> <span style="color: var(--text-secondary);">${v.desc}</span></div>`).join("")}
                        </div>
                    </div>
                `;
            } else {
                promptVarsTip.innerHTML = "";
            }
        }

        promptRoleSelect.addEventListener("change", loadActiveRolePrompt);

        // 保存提示词修改
        btnSavePrompt.addEventListener("click", () => {
            const role = promptRoleSelect.value;
            const prompts = DebatePrompts.getPrompts();
            
            if (!prompts[role]) return;

            prompts[role].system = promptSystemInput.value.trim();
            
            if (prompts[role].hasOwnProperty("user")) {
                prompts[role].user = promptUserInput.value.trim();
            }

            DebatePrompts.savePrompts(prompts);
            alert("提示词模版保存成功！对后续发言/总结即时生效。");
        });

        // 恢复默认提示词
        btnResetPrompt.addEventListener("click", () => {
            if (confirm("确定要恢复该角色的提示词为系统默认配置吗？")) {
                const role = promptRoleSelect.value;
                const defaultPrompts = DebatePrompts.DEFAULT_PROMPTS;
                const prompts = DebatePrompts.getPrompts();

                if (defaultPrompts[role]) {
                    prompts[role] = JSON.parse(JSON.stringify(defaultPrompts[role]));
                    DebatePrompts.savePrompts(prompts);
                    loadActiveRolePrompt();
                    alert("该角色提示词已成功重置为默认配置！");
                }
            }
        });
    }

    // 2. 状态机迁移与界面变化
    function setStatus(newStatus) {
        state.status = newStatus;
        console.log(`State transition to: ${newStatus}`);

        // 禁用/启用按钮
        els.deconstructBtn.disabled = (newStatus === 'DECONSTRUCTING');
        
        if (newStatus === 'INIT') {
            els.setupPanel.classList.remove("hidden");
            els.debateStancesPanel.classList.add("hidden");
            els.arenaPanel.classList.add("hidden");
            els.neutralSection.classList.add("hidden");
            els.debateTimeline.innerHTML = '';
            state.rounds = [];
            state.currentRound = 1;
            state.currentSpeaker = 'pro';
            state.isPaused = false;
            updatePlayPauseUI();
        } else if (newStatus === 'DECONSTRUCTING') {
            els.deconstructStatus.innerHTML = '<span class="spinner"></span> 正在让 AI 帮我们拆解观点，请稍后...';
            els.deconstructStatus.className = 'status-msg info';
        } else if (newStatus === 'DECONSTRUCTED') {
            els.deconstructStatus.innerHTML = '✨ 拆解成功！您可以修改下方的立场文字，满意后点击“开始辩论”进入擂台。';
            els.deconstructStatus.className = 'status-msg success';
            
            els.proStanceTitle.value = state.proTitle;
            els.proStanceText.value = state.proStance;
            els.conStanceTitle.value = state.conTitle;
            els.conStanceText.value = state.conStance;
            
            els.debateStancesPanel.classList.remove("hidden");
        } else if (newStatus === 'DEBATING') {
            els.setupPanel.classList.add("hidden");
            els.debateStancesPanel.classList.add("hidden");
            els.arenaPanel.classList.remove("hidden");
            
            const proConfig = DebateConfig.getApiConfigForRole('pro') || { model: '未指定' };
            const conConfig = DebateConfig.getApiConfigForRole('con') || { model: '未指定' };

            els.arenaTopicTitle.innerText = state.topic;
            els.proArenaName.innerText = state.proTitle;
            els.proArenaModel.innerText = `[${proConfig.model}]`;
            els.conArenaName.innerText = state.conTitle;
            els.conArenaModel.innerText = `[${conConfig.model}]`;
            els.roundBadge.innerText = `第 ${state.currentRound} / ${state.maxRounds} 轮`;
        }
    }

    // 3. 拆解观点逻辑
    els.deconstructBtn.addEventListener("click", async () => {
        const topic = els.topicInput.value.trim();
        if (!topic) {
            alert("请输入论题！");
            return;
        }

        // 检查分配的 API 配置
        if (!DebateConfig.isRoleConfigValid('splitter')) {
            alert("拆解 AI 的模型配置不完整或未关联。请点击右上角【设置 API】，在模型仓库中添加配置并绑定到角色。");
            els.apiPanel.classList.remove("hidden");
            return;
        }

        state.topic = topic;
        setStatus('DECONSTRUCTING');

        try {
            const splitterConfig = DebateConfig.getApiConfigForRole('splitter');
            const messages = [
                { role: 'system', content: DebatePrompts.PROMPTS.splitter.system },
                { role: 'user', content: DebatePrompts.PROMPTS.splitter.user(topic) }
            ];

            const responseText = await DebateLLM.callLLM(messages, splitterConfig, true);
            const parsed = DebateLLM.parseCleanJSON(responseText);

            state.proTitle = parsed.pro_title || '正方';
            state.proStance = parsed.pro_stance || '';
            state.conTitle = parsed.con_title || '反方';
            state.conStance = parsed.con_stance || '';

            setStatus('DECONSTRUCTED');
        } catch (error) {
            console.error(error);
            els.deconstructStatus.innerHTML = `❌ 观点拆解失败，原因：${error.message}`;
            els.deconstructStatus.className = 'status-msg error';
            state.status = 'INIT';
            els.deconstructBtn.disabled = false;
        }
    });

    // 4. 点击开始辩论
    els.startDebateBtn.addEventListener("click", () => {
        // 保存修改后的立场
        state.proTitle = els.proStanceTitle.value.trim();
        state.proStance = els.proStanceText.value.trim();
        state.conTitle = els.conStanceTitle.value.trim();
        state.conStance = els.conStanceText.value.trim();

        if (!state.proTitle || !state.proStance || !state.conTitle || !state.conStance) {
            alert("立场标题和核心观点不能为空！");
            return;
        }

        // 读取设置的轮数
        const roundsInput = document.getElementById("max-rounds-input");
        if (roundsInput) {
            const val = parseInt(roundsInput.value, 10);
            if (!isNaN(val) && val >= 1 && val <= 20) {
                state.maxRounds = val;
            } else {
                state.maxRounds = 5;
            }
        }

        // 验证辩友 API 配置
        if (!DebateConfig.isRoleConfigValid('pro') || !DebateConfig.isRoleConfigValid('con')) {
            alert("正方或反方绑定的模型配置不完整，请先进行配置并绑定！");
            els.apiPanel.classList.remove("hidden");
            return;
        }

        // 读取播放模式
        const stepModeRadio = document.querySelector('input[name="play-mode"]:checked');
        state.stepMode = stepModeRadio ? stepModeRadio.value === 'step' : false;

        setStatus('DEBATING');
        
        // 开始播放
        state.isPaused = false;
        updatePlayPauseUI();
        
        // 先执行开场陈述阶段
        state.debatePhase = 'OPENING'; // OPENING, ROUNDS
        runOpeningStatements();
    });

    // 5. 开场陈述阶段
    async function runOpeningStatements() {
        if (state.status !== 'DEBATING' || state.isPaused) return;
        
        els.roundBadge.innerText = '开场陈述';
        
        // 先正方开场
        try {
            const proBubbleId = 'opening-pro';
            appendBubblePlaceholder('pro', proBubbleId);
            
            const proConfig = DebateConfig.getApiConfigForRole('pro');
            const proMessages = [
                { role: 'system', content: `你正在参加一场关于「${state.topic}」的批判性思维训练对话。你的立场是【正方】：${state.proStance}。现在是开场陈述环节。\n\n【输出格式要求 - 必须严格遵守】：\n你的发言必须以以下格式输出，不能省略任何标记：\n\n【观点】：你的立场陈述\n\n【推理过程】：你的推理路径、前提假设、信息来源\n\n【自我质疑】：你可能忽略的信息、可能存在的偏误\n\n控制在200-300字。` },
                { role: 'user', content: '请发表正方开场立论陈词。' }
            ];
            
            const proResponse = await DebateLLM.callLLM(proMessages, proConfig, false);
            state.rounds.push({ sender: 'pro', content: proResponse, phase: 'opening' });
            updateBubbleContent(proBubbleId, proResponse);
            
            // 单步模式：等待用户点击
            if (state.stepMode) {
                state.isPaused = true;
                updatePlayPauseUI();
                await waitForStep();
            } else {
                await new Promise(r => setTimeout(r, 1500));
            }
            
            // 再反方开场
            const conBubbleId = 'opening-con';
            appendBubblePlaceholder('con', conBubbleId);
            
            const conConfig = DebateConfig.getApiConfigForRole('con');
            const conMessages = [
                { role: 'system', content: `你正在参加一场关于「${state.topic}」的批判性思维训练对话。你的立场是【反方】：${state.conStance}。正方刚刚发表了开场陈述：\n\n${proResponse}\n\n现在是你的开场陈述环节。\n\n【输出格式要求 - 必须严格遵守】：\n你的发言必须以以下格式输出，不能省略任何标记：\n\n【观点】：你的立场陈述\n\n【推理过程】：你的推理路径、前提假设、信息来源\n\n【自我质疑】：你可能忽略的信息、可能存在的偏误\n\n控制在200-300字。` },
                { role: 'user', content: '请发表反方开场立论陈词。' }
            ];
            
            const conResponse = await DebateLLM.callLLM(conMessages, conConfig, false);
            state.rounds.push({ sender: 'con', content: conResponse, phase: 'opening' });
            updateBubbleContent(conBubbleId, conResponse);
            
            // 单步模式：等待用户点击
            if (state.stepMode) {
                state.isPaused = true;
                updatePlayPauseUI();
                await waitForStep();
            } else {
                await new Promise(r => setTimeout(r, 1500));
            }
            
            // 开场陈述完成，进入正式辩论轮次
            state.debatePhase = 'ROUNDS';
            state.currentSpeaker = 'pro';
            
            if (!state.isPaused) {
                setTimeout(runDebateLoop, 1500);
            }
            
        } catch (error) {
            console.error('开场陈述失败:', error);
            showErrorInBubble('opening-pro', error.message);
            state.isPaused = true;
            updatePlayPauseUI();
        }
    }

    // 5. 辩论循环主逻辑
    async function runDebateLoop() {
        if (state.status !== 'DEBATING' || state.isPaused) return;

        // 如果超出最大轮数，转向中立方提问阶段
        if (state.currentRound > state.maxRounds) {
            startNeutralQuestioning();
            return;
        }

        els.roundBadge.innerText = `第 ${state.currentRound} / ${state.maxRounds} 轮`;

        const speaker = state.currentSpeaker;
        
        // 1. 创建气泡骨架（加载中状态）
        const bubbleId = `bubble-${state.currentRound}-${speaker}`;
        appendBubblePlaceholder(speaker, bubbleId);

        // 2. 联网搜索（若启用且配置了 API Key）
        let searchContext = "";
        const searchConfig = DebateConfig.getSearchConfig();
        const config = DebateConfig.getApiConfigForRole(speaker);

        if (searchConfig && searchConfig.enabled && searchConfig.key) {
            const searchStatusId = `search-status-${state.currentRound}-${speaker}`;
            appendSearchStatusPlaceholder(speaker, searchStatusId, "正在析取互联网搜索词...");

            try {
                const lastRoundText = state.rounds.length > 0 ? state.rounds[state.rounds.length - 1].content : "";
                const roleName = speaker === 'pro' ? state.proTitle : state.conTitle;
                const extractorMessages = [
                    { role: 'system', content: DebatePrompts.PROMPTS.searchQueryExtractor.system },
                    { role: 'user', content: DebatePrompts.PROMPTS.searchQueryExtractor.user(state.topic, lastRoundText, roleName) }
                ];

                const extractorResponse = await DebateLLM.callLLM(extractorMessages, config, true);
                const parsedExtractor = DebateLLM.parseCleanJSON(extractorResponse);
                
                // 支持新的多搜索词格式
                const queries = parsedExtractor.queries || [parsedExtractor.query];
                const validQueries = queries.filter(q => q && q !== "无");

                if (validQueries.length > 0) {
                    const queryText = validQueries.join('", "');
                    updateSearchStatusText(searchStatusId, `正在联网检索: "${queryText}"...`);
                    
                    // 执行多个搜索
                    const allResults = [];
                    for (const q of validQueries) {
                        try {
                            const results = await DebateLLM.searchWeb(q, searchConfig);
                            if (results && results.length > 0) {
                                allResults.push(...results.slice(0, 2)); // 每个搜索词取前2条
                            }
                        } catch (e) {
                            console.warn(`搜索 "${q}" 失败:`, e);
                        }
                    }
                    
                    if (allResults.length > 0) {
                        // 去重
                        const seen = new Set();
                        const uniqueResults = allResults.filter(r => {
                            if (seen.has(r.url)) return false;
                            seen.add(r.url);
                            return true;
                        });
                        
                        searchContext = uniqueResults.map((res, i) => 
                            `[来源 ${i+1}] 标题: ${res.title}\n链接: ${res.url}\n内容: ${res.content}`
                        ).join('\n\n');
                        
                        updateSearchStatusText(searchStatusId, `🔍 联网检索成功：已引用 ${uniqueResults.length} 条数据`);
                    } else {
                        updateSearchStatusText(searchStatusId, `🔍 联网检索结束：未找到相关数据`);
                    }
                } else {
                    removeSearchStatusPlaceholder(searchStatusId);
                }
            } catch (searchErr) {
                console.error("搜索集成出错:", searchErr);
                const searchStatusEl = document.getElementById(searchStatusId);
                if (searchStatusEl) {
                    searchStatusEl.style.color = '#f87171';
                    searchStatusEl.innerText = `⚠️ 联网搜索失败: ${searchErr.message}`;
                }
            }
        }

        // 3. 构造对话历史与 API 配置
        const messages = buildChatHistoryForSpeaker(speaker, searchContext);

        try {
            // 4. 请求 API 获取回答
            const content = await DebateLLM.callLLM(messages, config);

            // 5. 填充真实内容，渲染气泡
            updateBubbleContent(bubbleId, content);

            // 保存到记录中
            state.rounds.push({
                sender: speaker,
                content: content,
                roleName: speaker === 'pro' ? state.proTitle : state.conTitle
            });

            // 6. 切换轮次/发言人
            if (speaker === 'pro') {
                state.currentSpeaker = 'con';
            } else {
                state.currentSpeaker = 'pro';
                state.currentRound++;
            }

            // 7. 自动进行下一步
            if (state.stepMode) {
                // 单步模式：暂停等待用户点击
                state.isPaused = true;
                updatePlayPauseUI();
                await waitForStep();
            } else if (!state.isPaused) {
                setTimeout(runDebateLoop, 1500); // 留 1.5 秒空档
            }
        } catch (error) {
            console.error(error);
            showErrorInBubble(bubbleId, error.message);
            state.isPaused = true;
            updatePlayPauseUI();
        }
    }

    // 构造当前辩友能看到的上下文历史
    function buildChatHistoryForSpeaker(speaker, searchContext = "") {
        const systemPrompt = speaker === 'pro' 
            ? DebatePrompts.PROMPTS.pro.system(state.proStance, state.conStance, state.topic)
            : DebatePrompts.PROMPTS.con.system(state.proStance, state.conStance, state.topic);

        const apiMessages = [{ role: 'system', content: systemPrompt }];

        // 把之前的辩论轮次按格式推进上下文
        state.rounds.forEach(round => {
            if (round.sender === speaker) {
                apiMessages.push({ role: 'assistant', content: round.content });
            } else {
                const prefix = round.sender === 'pro' ? `【${state.proTitle}】：` : `【${state.conTitle}】：`;
                apiMessages.push({ role: 'user', content: `${prefix}${round.content}` });
            }
        });

        // 如果有搜索的上下文，在此处注入
        if (searchContext) {
            apiMessages.push({
                role: 'user',
                content: `【网络检索背景事实与名言数据引用】：\n${searchContext}\n\n请在接下来的发言中，自然地融入上述检索到的网络真实数据或名人名言以加强立论说服力。`
            });
        }

        // 注入引导提示词
        if (state.rounds.length === 0) {
            apiMessages.push({ role: 'user', content: `请开始辩论。作为正方（${state.proTitle}），请先发表你的开场立论陈词！` });
        } else if (state.debatePhase === 'OPENING' && state.rounds.length === 1 && speaker === 'con') {
            apiMessages.push({ role: 'user', content: `请反驳正方的立论，并阐述你作为反方（${state.conTitle}）的立论观点！` });
        } else {
            const oppName = speaker === 'pro' ? state.conTitle : state.proTitle;
            apiMessages.push({ role: 'user', content: `请针对${oppName}刚才的论述，进行犀利的反驳和己方观点的深入论证。坚决不要妥协！` });
        }

        return apiMessages;
    }

    // 6. 中立方介入提问
    async function startNeutralQuestioning() {
        state.status = 'NEUTRAL_QUESTIONING';
        state.isPaused = true;
        updatePlayPauseUI();

        els.neutralSection.classList.remove("hidden");
        els.neutralQuestionCard.classList.remove("hidden");
        els.neutralQuestionPro.innerHTML = '<span class="spinner"></span> 中立方正在梳理辩论记录，思考问题中...';
        els.neutralQuestionCon.innerHTML = '<span class="spinner"></span>';

        // 验证中立方配置
        if (!DebateConfig.isRoleConfigValid('neutral')) {
            alert("中立方绑定的模型配置不完整，无法进行提问和裁决。请配置后继续。");
            els.apiPanel.classList.remove("hidden");
            return;
        }

        // 构建辩论全文文本
        const transcript = state.rounds.map((r, i) => {
            const roundIndex = Math.floor(i / 2) + 1;
            return `[第 ${roundIndex} 轮 - ${r.roleName}]: ${r.content}`;
        }).join('\n\n');

        try {
            const neutralConfig = DebateConfig.getApiConfigForRole('neutral');
            const messages = [
                { role: 'system', content: DebatePrompts.PROMPTS.neutralQuestioner.system },
                { role: 'user', content: DebatePrompts.PROMPTS.neutralQuestioner.user(transcript) }
            ];

            const response = await DebateLLM.callLLM(messages, neutralConfig, true);
            const parsed = DebateLLM.parseCleanJSON(response);

            state.questions = parsed;
            
            els.neutralQuestionPro.innerText = `对正方（${state.proTitle}）提问：\n${parsed.question_to_pro}`;
            els.neutralQuestionCon.innerText = `对反方（${state.conTitle}）提问：\n${parsed.question_to_con}`;

            // 滚动到底部
            els.neutralSection.scrollIntoView({ behavior: 'smooth' });

            // 自动开始答辩阶段
            setTimeout(startRespondingToNeutral, 2000);
        } catch (error) {
            console.error(error);
            els.neutralQuestionPro.innerText = `❌ 中立方思考失败，原因：${error.message}`;
            els.neutralQuestionCon.innerText = '';
        }
    }

    // 7. 正反方回答问题
    async function startRespondingToNeutral() {
        state.status = 'RESPONDING_TO_NEUTRAL';
        els.answersCard.classList.remove("hidden");
        els.answerProText.innerHTML = '<span class="spinner"></span> 正方正在构思答辩...';
        els.answerConText.innerHTML = '<span class="spinner"></span> 反方正在构思答辩...';

        els.answersCard.scrollIntoView({ behavior: 'smooth' });

        try {
            // 正方回答
            const proConfig = DebateConfig.getApiConfigForRole('pro');
            const proMessages = buildChatHistoryForSpeaker('pro');
            proMessages.push({ role: 'user', content: `【中立方主席提问】：${state.questions.question_to_pro}\n\n请针对这个提问做出深度正面解答，坚守你的立场并有理有据地进行论证，不超过 250 字。` });
            
            state.proAnswer = await DebateLLM.callLLM(proMessages, proConfig);
            els.answerProText.innerText = state.proAnswer;

            // 反方回答
            const conConfig = DebateConfig.getApiConfigForRole('con');
            const conMessages = buildChatHistoryForSpeaker('con');
            conMessages.push({ role: 'user', content: `【中立方主席提问】：${state.questions.question_to_con}\n\n请针对这个提问做出深度正面解答，坚守你的立场并有理有据地进行论证，不超过 250 字。` });

            state.conAnswer = await DebateLLM.callLLM(conMessages, conConfig);
            els.answerConText.innerText = state.conAnswer;

            // 进行裁判决
            setTimeout(startJudging, 2500);
        } catch (error) {
            console.error(error);
            els.answerProText.innerText = `❌ 答辩出错: ${error.message}`;
            els.answerConText.innerText = `❌ 答辩出错: ${error.message}`;
        }
    }

    // 8. 中立方终审投票与总结
    async function startJudging() {
        state.status = 'JUDGING';
        els.judgmentCard.classList.remove("hidden");
        
        els.decisionReminderBanner.innerHTML = '';
        els.proAnalysisText.innerHTML = '<span class="spinner"></span> 撰写正方思维分析...';
        els.conAnalysisText.innerHTML = '<span class="spinner"></span> 撰写反方思维分析...';
        els.cognitiveBiasesText.innerHTML = '<span class="spinner"></span> 正在分析认知偏差...';
        els.thinkingQualityText.innerHTML = '<span class="spinner"></span> 正在评估思维质量...';
        els.missedDimensionsText.innerHTML = '<span class="spinner"></span> 正在梳理被忽略的维度...';
        els.suggestionsText.innerHTML = '<span class="spinner"></span> 正在撰写思考建议...';
        els.summaryText.innerHTML = '<span class="spinner"></span> 正在生成思维训练复盘...';

        els.judgmentCard.scrollIntoView({ behavior: 'smooth' });

        const transcript = state.rounds.map((r, i) => {
            const roundIndex = Math.floor(i / 2) + 1;
            return `[第 ${roundIndex} 轮 - ${r.roleName}]: ${r.content}`;
        }).join('\n\n');

        try {
            const neutralConfig = DebateConfig.getApiConfigForRole('neutral');
            const messages = [
                { role: 'system', content: DebatePrompts.PROMPTS.neutralJudge.system },
                { role: 'user', content: DebatePrompts.PROMPTS.neutralJudge.user(transcript, state.proAnswer, state.conAnswer) }
            ];

            const response = await DebateLLM.callLLM(messages, neutralConfig, true);
            const parsed = DebateLLM.parseCleanJSON(response);
            
            // 调试：在控制台查看 AI 返回的完整 JSON
            console.log('[中立裁判] AI 返回的 JSON:', JSON.stringify(parsed, null, 2));
            console.log('[中立裁判] 所有字段名:', Object.keys(parsed));
            function getField(obj, ...keywords) {
                if (!obj) return '';
                // 精确匹配
                for (const kw of keywords) {
                    if (obj[kw]) return typeof obj[kw] === 'string' ? obj[kw].replace(/\n/g, '<br>') : '';
                }
                // 模糊匹配：遍历所有 key
                for (const key of Object.keys(obj)) {
                    for (const kw of keywords) {
                        if (key.toLowerCase().includes(kw.toLowerCase().replace(/_/g, ''))) {
                            const val = obj[key];
                            if (val && typeof val === 'string') return val.replace(/\n/g, '<br>');
                        }
                    }
                }
                return '';
            }

            state.judgment = parsed;

            // 渲染免责声明和决策分析
            els.decisionReminderBanner.innerHTML = `<span style="font-weight: 700; margin-right: 5px;">⚠️ 思维训练提醒：</span>${getField(parsed, 'user_reminder', 'reminder') || '真正的批判性思维是持续的自我觉察与修正过程，而非找到正确答案。'}`;
            
            els.proAnalysisText.innerHTML = getField(parsed, 'pro_analysis', 'proAnalysis', '正方') || '（AI 未返回此部分）';
            els.conAnalysisText.innerHTML = getField(parsed, 'con_analysis', 'conAnalysis', '反方') || '（AI 未返回此部分）';
            els.cognitiveBiasesText.innerHTML = getField(parsed, 'cognitive_biases', 'cognitiveBiases', 'biases', '认知偏差') || '（AI 未返回此部分）';
            els.thinkingQualityText.innerHTML = getField(parsed, 'thinking_quality', 'thinkingQuality', 'quality', '思维质量') || '（AI 未返回此部分）';
            els.missedDimensionsText.innerHTML = getField(parsed, 'missed_dimensions', 'missedDimensions', 'dimensions', '被忽略') || '（AI 未返回此部分）';
            els.suggestionsText.innerHTML = getField(parsed, 'decision_suggestions', 'suggestions', '建议') || '（AI 未返回此部分）';
            els.summaryText.innerHTML = getField(parsed, 'neutral_summary', 'summary', '总结') || '（AI 未返回此部分）';

            state.status = 'FINISHED';
        } catch (error) {
            console.error(error);
            els.decisionReminderBanner.innerHTML = `<span style="color: var(--color-pro); font-weight: 700;">❌ 思维训练报告生成失败：</span>${error.message}`;
            els.proAnalysisText.innerText = '生成失败';
            els.conAnalysisText.innerText = '生成失败';
            els.cognitiveBiasesText.innerText = '生成失败';
            els.thinkingQualityText.innerText = '生成失败';
            els.missedDimensionsText.innerText = '生成失败';
            els.suggestionsText.innerText = '生成失败';
            els.summaryText.innerText = '生成失败';
        }
    }

    // --- UI 渲染辅助函数 ---

    // 渲染骨架气泡
    function appendBubblePlaceholder(speaker, id) {
        const isPro = speaker === 'pro';
        const avatar = isPro ? '🔴' : '🔵';
        const name = isPro ? state.proTitle : state.conTitle;
        const sideClass = isPro ? 'pro-bubble-wrapper' : 'con-bubble-wrapper';

        const html = `
            <div class="bubble-wrapper ${sideClass}" id="${id}">
                <div class="bubble-meta">
                    <span class="avatar">${avatar}</span>
                    <span class="name">${name}</span>
                </div>
                <div class="bubble-content loading">
                    <span class="spinner"></span> 思考发言中...
                </div>
            </div>
        `;
        els.debateTimeline.insertAdjacentHTML('beforeend', html);
        
        // 自动滚动到底部
        els.debateTimeline.scrollTop = els.debateTimeline.scrollHeight;
    }

    // 填充骨架气泡内容 - 支持三段式展示
    function updateBubbleContent(id, content) {
        const bubble = document.getElementById(id);
        if (!bubble) return;

        const contentEl = bubble.querySelector(".bubble-content");
        contentEl.classList.remove("loading");
        
        // 解析三段式内容
        const sections = parseThreeSections(content);
        
        if (sections) {
            // 有三段式结构，分区展示
            contentEl.innerHTML = `
                <div class="debate-sections">
                    <div class="debate-section section-viewpoint">
                        <div class="section-label">💡 观点</div>
                        <div class="section-content">${formatText(sections.viewpoint)}</div>
                    </div>
                    <div class="debate-section section-reasoning">
                        <div class="section-label">🔗 推理过程</div>
                        <div class="section-content">${formatText(sections.reasoning)}</div>
                    </div>
                    <div class="debate-section section-doubt">
                        <div class="section-label">❓ 自我质疑</div>
                        <div class="section-content">${formatText(sections.doubt)}</div>
                    </div>
                </div>
            `;
        } else {
            // 没有三段式结构，直接展示（兼容旧格式）
            contentEl.innerHTML = formatText(content);
        }
        
        els.debateTimeline.scrollTop = els.debateTimeline.scrollHeight;
    }
    
    // 解析三段式内容
    function parseThreeSections(content) {
        // 尝试多种格式匹配
        const markers = [
            // 【观点】【推理过程】【自我质疑】
            { v: /(?:^|\n)\s*(?:【观点】|💡\s*观点)[：:]*\s*/i, r: /(?:^|\n)\s*(?:【推理过程】|🔗\s*推理过程)[：:]*\s*/i, d: /(?:^|\n)\s*(?:【自我质疑】|❓\s*自我质疑)[：:]*\s*/i },
            // **观点** **推理过程** **自我质疑**
            { v: /(?:^|\n)\s*(?:\*\*观点\*\*|\*\*💡\s*观点\*\*)[：:]*\s*/i, r: /(?:^|\n)\s*(?:\*\*推理过程\*\*|\*\*🔗\s*推理过程\*\*)[：:]*\s*/i, d: /(?:^|\n)\s*(?:\*\*自我质疑\*\*|\*\*❓\s*自我质疑\*\*)[：:]*\s*/i },
            // a) b) c) 或 1. 2. 3.
            { v: /(?:^|\n)\s*(?:[aA]|1)[)）.][：:]*\s*/i, r: /(?:^|\n)\s*(?:[bB]|2)[)）.][：:]*\s*/i, d: /(?:^|\n)\s*(?:[cC]|3)[)）.][：:]*\s*/i }
        ];
        
        for (const m of markers) {
            const vMatch = content.match(m.v);
            const rMatch = content.match(m.r);
            const dMatch = content.match(m.d);
            
            if (vMatch && rMatch) {
                const vStart = vMatch.index + vMatch[0].length;
                const rStart = rMatch.index + rMatch[0].length;
                
                const viewpoint = content.substring(vStart, rMatch.index).trim();
                
                if (dMatch) {
                    const dStart = dMatch.index + dMatch[0].length;
                    const reasoning = content.substring(rStart, dMatch.index).trim();
                    const doubt = content.substring(dStart).trim();
                    
                    if (viewpoint && reasoning && doubt) {
                        return { viewpoint, reasoning, doubt };
                    }
                } else {
                    // 没有自我质疑标记，尝试按段落拆分
                    const reasoning = content.substring(rStart).trim();
                    if (viewpoint && reasoning) {
                        return { viewpoint, reasoning, doubt: '（未提供自我质疑）' };
                    }
                }
            }
        }
        
        return null;
    }
    
    // 格式化文本（换行转br）
    function formatText(text) {
        return text.replace(/\n/g, '<br>');
    }

    // 在气泡中显示错误
    function showErrorInBubble(id, errMsg) {
        const bubble = document.getElementById(id);
        if (!bubble) return;
        const contentEl = bubble.querySelector(".bubble-content");
        contentEl.classList.remove("loading");
        contentEl.classList.add("error");
        contentEl.innerText = `⚠️ 错误: ${errMsg}`;
    }

    // 单步模式：等待用户点击下一步
    function waitForStep() {
        return new Promise(resolve => {
            function onStepClick() {
                els.stepBtn.removeEventListener('click', onStepClick);
                state.isPaused = false;
                updatePlayPauseUI();
                resolve();
            }
            els.stepBtn.addEventListener('click', onStepClick);
            // 也支持点击暂停/继续按钮
            function onPauseResume() {
                if (!state.isPaused) {
                    els.playPauseBtn.removeEventListener('click', onPauseResume);
                    els.stepBtn.removeEventListener('click', onStepClick);
                    // 切换到自动模式
                    state.stepMode = false;
                    resolve();
                }
            }
            els.playPauseBtn.addEventListener('click', onPauseResume);
        });
    }

    // 搜索状态辅助函数
    function appendSearchStatusPlaceholder(speaker, id, text) {
        const wrapper = document.createElement("div");
        wrapper.id = id;
        wrapper.className = "search-status-info";
        wrapper.innerHTML = `🌐 <span class="search-text">${text}</span>`;
        
        els.debateTimeline.appendChild(wrapper);
        els.debateTimeline.scrollTop = els.debateTimeline.scrollHeight;
    }

    function updateSearchStatusText(id, text) {
        const el = document.getElementById(id);
        if (el) {
            const span = el.querySelector(".search-text");
            if (span) span.innerText = text;
        }
    }

    function removeSearchStatusPlaceholder(id) {
        const el = document.getElementById(id);
        if (el) {
            el.remove();
        }
    }

    // 播放/暂停 UI 切换
    function updatePlayPauseUI() {
        if (state.isPaused) {
            els.playPauseBtn.innerHTML = '▶️ 继续';
            els.stepBtn.disabled = false;
        } else {
            els.playPauseBtn.innerHTML = '⏸️ 暂停';
            els.stepBtn.disabled = true;
        }
    }

    // 交互按键绑定
    els.playPauseBtn.addEventListener("click", () => {
        if (state.status !== 'DEBATING') return;
        state.isPaused = !state.isPaused;
        updatePlayPauseUI();
        if (!state.isPaused) {
            runDebateLoop();
        }
    });

    els.stepBtn.addEventListener("click", () => {
        if (state.status !== 'DEBATING' || !state.isPaused) return;
        runDebateLoop();
    });

    els.resetBtn.addEventListener("click", () => {
        if (confirm("确定要重置当前辩论，重新输入新论题吗？")) {
            setStatus('INIT');
        }
    });

    // 初始化 API 配置
    initSettings();
    // 初始状态
    setStatus('INIT');
});

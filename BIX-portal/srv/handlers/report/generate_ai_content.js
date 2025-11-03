module.exports = (srv) => {
    srv.on('generate_ai_content', async (req) => {
        const { type, start_date, end_date, org_id, config, year, month, org_tp } = req.data;
        
        try {
            console.log('AI 컨텐츠 생성 시작:', { type, start_date, end_date, org_id, year, month, org_tp });
            
            // config 파싱
            const configData = JSON.parse(config);
            
            // 1. 컨텐츠 생성을 위한 기본 데이터 수집
            const contentData = await collectContentData(type, start_date, end_date, org_id, year, month, org_tp);

            // 2. AI 컨텐츠 생성
            const aiContent = await generateAIContent(contentData, configData);
            
            // 3. 파이프라인 요약 데이터 생성
            let pipelineSummary = null;
            if (configData.additional_data?.pipeline_summary?.enabled) {
                pipelineSummary = await generatePipelineSummary(contentData, configData);
            }
            
            return {
                ai_content: aiContent,
                pipeline_summary: pipelineSummary,
                status: 'success'
            };
            
        } catch (error) {
            console.error('AI 컨텐츠 생성 실패:', error);
            
            // 실패 시 config의 fallback 데이터 반환
            try {
                const configData = JSON.parse(config);
                return {
                    ai_content: configData.fallback_data.ai_content,
                    status: 'fallback',
                    error: error
                };
            } catch {
                throw error; // config 파싱도 실패하면 에러
            }
        }
    });

    // AI 컨텐츠 생성 함수
    async function generateAIContent(contentData, configData) {
        const ai_api = await cds.connect.to('AIService');
        
        // config 기반 interaction 데이터 구성
        const interactionData = {
            interaction: {
                type: "context_fill",
                timestamp: new Date().toISOString()
            },
            context: {
                id: configData.ai_config.context_id,
                functions: configData.ai_config.functions.map(funcConfig => ({
                    name: funcConfig.name,
                    params: processParams(funcConfig.params, contentData)
                })),
                global_params: {}
            }
        };

        console.log('AI 서비스 호출 데이터:', JSON.stringify(interactionData, null, 2));
    
        try {
            // AI 서비스 호출
            const aiResult = await ai_api.process_interaction({
                context: JSON.stringify(interactionData)
            });
            
            console.log('AI 서비스 응답:', aiResult);
            
            // taskId가 없으면 즉시 완료된 것으로 처리
            if (!aiResult.taskId) {
                console.log('즉시 완료된 응답 처리');
                return parseAIResult(aiResult, configData);
            }
            
            // 폴링으로 결과 확인
            const finalResult = await pollForResult(ai_api, aiResult.taskId);
            
            // 결과 파싱
            return parseAIResult(finalResult, configData); 
        } catch (error) {
            console.error('AI 서비스 호출 또는 처리 중 오류:', error);
            throw error;
        }
    }

    // 파라미터 템플릿 처리
    function processParams(paramsTemplate, contentData) {
        const processedParams = {};
        
        Object.keys(paramsTemplate).forEach(key => {
            let value = paramsTemplate[key];
            
            // 템플릿 변수 치환
            if (typeof value === 'string' && value.startsWith('${') && value.endsWith('}')) {
                const variableName = value.slice(2, -1);
                processedParams[key] = contentData[variableName] || '';
            }
            else {
                processedParams[key] = value;
            }
        });
        
        return processedParams;
    }

    // 폴링으로 결과 확인
    async function pollForResult(ai_api, taskId) {
        const MAX_TRIES = 20;
        const POLL_INTERVAL = 3500;
        const INITIAL_DELAY = 10000;

        console.log(`폴링 시작: taskId=${taskId}, 최대 시도 횟수: ${MAX_TRIES}`);
        
        await new Promise(resolve => setTimeout(resolve, INITIAL_DELAY));
        
        for (let tries = 0; tries < MAX_TRIES; tries++) {
            console.log(`폴링 시도 ${tries + 1}/${MAX_TRIES}`);
            
            try {
                const statusResult = await ai_api.check_task_status({ taskId });
                
                console.log(`상태 응답:`, statusResult);
                
                if (!statusResult) {
                    console.log('상태 응답이 없음, 다음 시도 대기 중...');
                    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));
                    continue;
                }
                
                console.log(`작업 상태: ${statusResult.status}`);
                
                if (['COMPLETED', 'completed'].includes(statusResult.status)) {
                    console.log('작업 완료됨');
                    const result = statusResult.result ? 
                        (typeof statusResult.result === 'string' ? JSON.parse(statusResult.result) : statusResult.result) :
                        statusResult;
                    console.log('최종 결과 타입:', typeof result);
                    return result;
                }
                
                if (['FAILED', 'failed'].includes(statusResult.status)) {
                    console.error('AI 작업 실패:', statusResult.error);
                    throw new Error(statusResult.error || 'AI 처리 실패');
                }
                
                if (['PENDING', 'pending', 'RUNNING', 'running'].includes(statusResult.status)) {
                    console.log(`작업 진행 중... (${statusResult.status})`);
                    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));
                    continue;
                }
                
                console.log(`알 수 없는 상태: ${statusResult.status}`);
                
            } catch (error) {
                console.error(`폴링 시도 ${tries + 1} 중 오류:`, error);
                
                // API 호출 자체가 실패한 경우는 재시도
                if (tries < MAX_TRIES - 1) {
                    console.log('다음 시도까지 대기 중...');
                    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));
                    continue;
                }
                else {
                    throw error;
                }
            }
            
            await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));
        }
        
        console.error(`최대 시도 횟수 초과: ${MAX_TRIES}회`);
        throw new Error(`AI 컨텐츠 생성 시간 초과 (${MAX_TRIES * POLL_INTERVAL / 1000}초)`);
    }

    // 데이터 수집 함수
    async function collectContentData(type, start_date, end_date, org_id, year, month, org_tp) {
        const startDate = new Date(start_date);
        const endDate = new Date(end_date);
        
        const lastStartDate = new Date(startDate);
        lastStartDate.setDate(startDate.getDate() - 7);
        
        const lastEndDate = new Date(endDate);
        lastEndDate.setDate(endDate.getDate() - 7);
        
        return {
            start_date,
            end_date,
            last_start_date: formatDate(lastStartDate),
            last_end_date: formatDate(lastEndDate),
            org_id: org_id || '5',
            type,
            year: year || new Date().getFullYear().toString(),
            month: month || (new Date().getMonth() + 1).toString().padStart(2, '0'),
            org_tp: org_tp
        };
    }

    // 파이프라인 요약 데이터 생성
    async function generatePipelineSummary(contentData, configData) {
        const pl_api = await cds.connect.to('PL_Service');
        
        const summaryConfig = configData.additional_data.pipeline_summary;
        const summaryType = summaryConfig.type || 'dt';
        
        let params = {
            org_id: contentData.org_id,
            start_date: contentData.start_date,
            end_date: contentData.end_date
        };
        
        // DT 타입인 경우에만 type 파라미터 추가
        if (summaryType === 'dt') {
            params.type = 'dt';
        }
        
        console.log(`파이프라인 요약 생성 (${summaryType}):`, params);
        
        const result = await pl_api.get_ai_total_rodr(params);
        
        const data = result[0];
        const rodrAmount = Math.floor(Number(data.rodr_amt) / 100000000) || 0;
        const rodrCount = data.rodr_cnt || 0;
        const lastAmountGap = Math.floor(Number(data.curr_last_rodr_amt) / 100000000) || 0;
        const lastCountGap = data.curr_last_rodr_cnt || 0;
        
        return {
            total_rodr: `총 사업 규모 ${formatJoAmount(rodrAmount)}억 / ${rodrCount}건 `,
            total_gap: ` (전주대비 ${formatJoAmount(lastAmountGap, true)}억 / ${formatJoAmount(lastCountGap, true)}건)`
        };
    }
    
    // AI 결과 파싱 함수
    function parseAIResult(result, configData) {
        console.log('AI 결과 파싱 시작');
        let content = result?.agent_result?.executive_summary ||
                      result?.results?.final_report ||
                      result?.final_output || result;

        if (!content) {
            throw new Error('AI 결과 내용이 없습니다');
        }

        try {
            // JavaScript 문자열 연결 형태 처리
            if (typeof content === 'string' && content.includes("'\\n' +")) {
                // 문자열 연결 부분 제거 및 정리
                let cleanedContent = content
                    .replace(/'\s*\\n'\s*\+/g, '')  // '\n' + 제거
                    .replace(/^\s*'/, '')           // 시작 따옴표 제거
                    .replace(/'\s*$/, '')           // 끝 따옴표 제거
                    .replace(/\\n/g, '\n')          // \n을 실제 줄바꿈으로 변환
                    .trim();
                
                content = cleanedContent;
            }

            // 이중 중괄호 제거 ({{ }} -> { })
            content = content.replace(/^\{\{/, '{').replace(/\}\}$/, '}');

            // JSON 파싱 전 제어 문자 완전 제거
            if (typeof content === 'string') {
                // 모든 제어 문자를 공백으로 대체
                content = content.replace(/[\x00-\x1F\x7F-\x9F]/g, ' ');
                
                // 연속된 공백을 하나로 정리
                content = content.replace(/\s+/g, ' ');
                
                // 줄바꿈 문자 제거
                content = content.replace(/\n/g, ' ').replace(/\r/g, ' ').replace(/\t/g, ' ');
                
                // JSON 키-값 쌍에서 불필요한 공백 제거
                content = content.replace(/"\s*:\s*/g, '":').replace(/,\s*/g, ',');
            }
            
            // JSON 문자열 파싱
            const jsonData = JSON.parse(content);
            
            // output_fields 기반 결과 구성
            const parsedResult = {};
            configData.output_fields.forEach(field => {
                parsedResult[field] = jsonData[field] || (field === 'summary' ? [] : '');
            });
            
            return parsedResult;
        } catch (error) {
            console.error('JSON 파싱 오류:', error);
            console.error('파싱 실패한 content:', content);
            throw error;
        }
    }

    // 유틸리티 함수들
    function formatDate(date) {
        return date.toISOString().split('T')[0];
    }

    function formatJoAmount(amount, withSign = false) {
        const absAmount = Math.abs(amount);
        const sign = withSign ? (amount > 0 ? "+" : amount < 0 ? "-" : "") : "";
        
        if (absAmount >= 10000) {
            const jo = Math.floor(absAmount / 10000);
            const eok = absAmount % 10000;
            return eok === 0 ? `${sign}${jo}조` : `${sign}${jo}조 ${eok.toLocaleString()}`;
        }
        
        return `${sign}${absAmount.toLocaleString()}`;
    }
};
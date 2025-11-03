module.exports = (srv) => {
    // generate_ai_content 모듈 로드
    const generateAIContentHandler = require('./generate_ai_content');
    let aiContentFunction = null;
    
    // generate_ai_content 핸들러를 함수로 추출
    const initAIContentFunction = () => {
        if (!aiContentFunction) {
            // generate_ai_content 모듈의 핸들러를 추출
            const tempSrv = {
                on: (event, handler) => {
                    if (event === 'generate_ai_content') {
                        aiContentFunction = handler;
                    }
                }
            };
            generateAIContentHandler(tempSrv);
        }
        return aiContentFunction;
    };

    const getOrgType = async (db, target_org_id) => {
        try {
            console.log(`조직 타입 조회: ${target_org_id}`);

            const result = await db.run(`
                SELECT ORG_TP 
                FROM COMMON_ORG_FULL_LEVEL_VIEW 
                WHERE ORG_ID = ?
            `, [target_org_id]);

            if (!result || result.length === 0) {
                throw new Error(`조직 ID ${target_org_id}를 찾을 수 없습니다.`);
            }

            const org_tp = result[0].ORG_TP;
            console.log(`조직 ID ${target_org_id}의 ORG_TP: ${org_tp}`);

            return org_tp;
        } catch (error) {
            console.error('org_tp 조회 중 오류:', error);
            throw error;
        }
    };

    srv.on('create_snapshot', async (req) => {
        const { type, report_id, report_period, target_org_id } = req.data;
        
        console.log(`=== 스냅샷 생성 시작 ===`);
        console.log('요청 파라미터:', { type, report_id, report_period, target_org_id });

        const db = await cds.connect.to('db');
        const component_list_view = db.entities('report').component_list_view;
        const report = db.entities('report').Execution;

        const pl_api = await cds.connect.to('PL_Service');
        const ai_api = await cds.connect.to('AIService');

        /** 
         *  [temp]
         * org_id <= report 종류에 따라서 전사/부문 id 구성하여 아래 로직 수행하도록 코드 추가필요
         * start_date / end_date <= report_period 파라미터 값에 따라서 시작,종료일 계산 로직 추가필요
         */

        // report_period 파싱 및 날짜 계산
        const dateInfo = parseReportPeriod(report_period);

        const org_id = target_org_id;
        
        // target_org_id를 기반으로 org_tp 조회
        const org_tp = await getOrgType(db, org_id);

        const start_date = dateInfo.start_date;
        const end_date = dateInfo.end_date;
        const year = dateInfo.year;
        const month = dateInfo.month;
        
        console.log('계산된 날짜 정보:', {
            period_type: dateInfo.type,
            period_info: dateInfo.period_info,
            start_date,
            end_date,
            year,
            month
        });

        try {
            /**
             * report_execution 데이터 포맷
             */
            const execute_data = {
                report_id: report_id,
                report_period: report_period,
                target_org_id: org_id,
                type: type,
                status: null,
                param_data: null,
                start_time: new Date(),
                end_time: null,
                component_results: []
            };

            const component_list = await SELECT.from(component_list_view).where({ report_id: report_id });
            console.log(`조회된 컴포넌트 수: ${component_list.length}`);

            // 각 컴포넌트 처리
            const results = await Promise.allSettled(component_list.map(async comp => {
                console.log(`--- 컴포넌트 처리 시작: ${comp.component_id} ---`);
                
                // report_component 에 api 정보가 있는 경우에 한하여 실행
                if (!comp.api) {
                    console.log(`컴포넌트 ${comp.component_id}: API 정보 없음, 건너뜀`);
                    return;
                }

                /**
                 * Component_Result 데이터 포맷
                 */
                let component_data = { 
                    component_id: comp.component_id,
                    page_number: comp.page_number,
                    display_order: comp.display_order,
                    result_data: null
                };

                try {
                    console.log(`컴포넌트 ${comp.component_id}: API = ${comp.api}`);
                    
                    let aApi = comp.api.split('/');
                    let srv_path = aApi[3];
                    let api_path = aApi[4].split('(')[0];
                    let aParams = aApi[4].split('(')[1].split(')')[0].split(',');
                    let srv, params = {};

                    console.log(`서비스 경로: ${srv_path}, API 경로: ${api_path}`);

                    // component 에서 호출하는 api 서비스객체 분기처리
                    if (srv_path === 'pl_api') {
                        srv = pl_api;
                    }
                    else if (srv_path === 'ai-api') {
                        srv = ai_api;
                    }
                    else if (srv_path === 'report') {
                        srv = this;
                    }
                    else {
                        throw new Error(`지원하지 않는 서비스 경로: ${srv_path}`);
                    }

                    // api 호출에 사용되는 고정값 파라미터, 보고서별 가변 파라미터(조직,시작/종료일) 설정
                    for (const p of aParams) {
                        let sKey = p.split('=')[0].trim();
                        let sValue = p.split('=')[1];
                        
                        if (!sValue.includes('${}')) {
                            // 고정 파라미터 값의 경우 그대로 사용 (따옴표 제거)
                            params[sKey] = sValue.replace(/['"]/g, '');
                        }
                        else {
                            // 보고서 타입 별 파라미터의 경우
                            switch (sKey) {
                                case 'type':
                                    params[sKey] = type;
                                    break;
                                case 'org_id':
                                    params[sKey] = org_id;
                                    break;
                                case 'start_date':
                                    params[sKey] = start_date;
                                    break;
                                case 'end_date':
                                    params[sKey] = end_date;
                                    break;
                                case 'org_tp':
                                    params[sKey] = org_tp;
                                    break;
                                case 'year':
                                    params[sKey] = year;
                                    break;
                                case 'month':
                                    params[sKey] = month;
                                    break;
                                case 'report_period':
                                    params[sKey] = report_period;
                                    break;
                                // 그 외 케이스 직접 추가
                                default:
                                    console.warn(`알 수 없는 파라미터: ${sKey}`);
                                    break;
                            }
                        }
                    }

                    console.log(`컴포넌트 ${comp.component_id}: 호출 파라미터 =`, params);

                    /**
                     * API 호출 = 스냅샷 데이터 호출
                     */
                    // 파라미터 view 조회 (ai-api의 경우)
                    if (aApi[aApi.length - 1] === 'Set') {
                        console.log(`컴포넌트 ${comp.component_id}: DB 함수 호출`);
                        
                        if (Object.prototype.hasOwnProperty.call(params, 'end_date')) {
                            component_data.result_data = await db.run(`
                                SELECT * FROM ai_${api_path}( start_date => ?, end_date => ? )`, 
                                [params.start_date, params.end_date]);
                        }
                        else {
                            component_data.result_data = await db.run(`
                                SELECT * FROM ai_${api_path}( start_date => ? )`, 
                                [params.start_date]);
                        }
                    } 
                    // function 조회 (report 서비스의 경우)
                    else {
                        console.log(`컴포넌트 ${comp.component_id}: 서비스 함수 호출`);
                        
                        // report 서비스인 경우 특별 처리
                        if (srv_path === 'report') {
                            console.log(`컴포넌트 ${comp.component_id}: AI 컨텐츠 생성 함수 직접 호출`);
                            
                            const aiHandler = initAIContentFunction();
                            const mockReq = { 
                                data: { 
                                    ...params, 
                                    config: comp.config, // config 필드 추가
                                    year: year,
                                    month: month,
                                    org_tp: org_tp
                                } 
                            };
                            console.log(`AI 컨텐츠 생성 요청 데이터:`, mockReq.data);
                            component_data.result_data = await aiHandler(mockReq);
                            
                        }
                        else {
                            component_data.result_data = await srv[api_path](params);
                        }
                    }
                    
                    console.log(`컴포넌트 ${comp.component_id}: 처리 완료 (데이터 크기: ${JSON.stringify(component_data.result_data).length})`);
                    
                    // 스냅샷 데이터 추가
                    execute_data.component_results.push(component_data);
                    
                } catch (error) {
                    console.error(`컴포넌트 ${comp.component_id} 처리 오류:`, error.message);
                    
                    // 오류가 발생해도 다른 컴포넌트 처리를 위해 빈 결과로 추가
                    component_data.result_data = null;
                    component_data.error_message = error.message;
                    execute_data.component_results.push(component_data);
                }
            }));

            // 처리 결과 요약
            const successful = results.filter(r => r.status === 'fulfilled').length;
            const failed = results.filter(r => r.status === 'rejected').length;
            console.log(`컴포넌트 처리 완료: 성공 ${successful}개, 실패 ${failed}개`);
            
            // 실행 종료 시간 설정
            execute_data.end_time = new Date();
            execute_data.status = failed > 0 ? 'PARTIAL_SUCCESS' : 'SUCCESS';
            
            /**
             * Deep Insert Execution + Component_Result 한번에 저장
             */
            console.log(`=== DB 저장 시작 ===`);
            await INSERT.into(report).entries(execute_data);
            console.log(`=== 스냅샷 생성 완료 ===`);

            return 'data saved';

        } catch (error) {
            console.error('=== 스냅샷 생성 실패 ===');
            console.error('오류 상세:', error);
            req.reject(503, error?.message || 'data save failed');
        }
    });
};

function parseReportPeriod(report_period) {
    try {
        console.log(`report_period 파싱 시작: ${report_period}`);
        
        // 패턴 1: 월간 보고서 (예: '2025-06')
        const monthlyMatch = report_period.match(/^(\d{4})-(\d{2})$/);
        if (monthlyMatch) {
            const year = parseInt(monthlyMatch[1]);
            const month = parseInt(monthlyMatch[2]);
            
            console.log(`월간 보고서: ${year}년 ${month}월`);
            
            // 해당 월의 첫 번째 날과 마지막 날
            const startDate = new Date(year, month - 1, 1); // 월의 첫 날
            const endDate = new Date(year, month, 0); // 월의 마지막 날
            
            return {
                type: 'monthly',
                year: year.toString(),
                month: month.toString().padStart(2, '0'),
                start_date: formatDate(startDate),
                end_date: formatDate(endDate),
                period_info: `${year}년 ${month}월 월간`
            };
        }
        
        // 패턴 2: 주간 보고서 (예: '2025-06-W3')
        const weeklyMatch = report_period.match(/^(\d{4})-(\d{2})-W(\d+)$/);
        if (weeklyMatch) {
            const year = parseInt(weeklyMatch[1]);
            const month = parseInt(weeklyMatch[2]);
            const weekNumber = parseInt(weeklyMatch[3]);
            
            console.log(`주간 보고서: ${year}년 ${month}월 ${weekNumber}주차`);
            
            // 해당 월의 첫 번째 날
            const firstDayOfMonth = new Date(year, month - 1, 1);
            
            // 해당 월 첫 번째 월요일 찾기
            const firstMonday = new Date(firstDayOfMonth);
            const dayOfWeek = firstDayOfMonth.getDay(); // 0=일요일, 1=월요일, ...
            const daysToMonday = dayOfWeek === 0 ? 1 : dayOfWeek === 1 ? 0 : (8 - dayOfWeek);
            firstMonday.setDate(firstDayOfMonth.getDate() + daysToMonday);
            
            // N주차 월요일 계산 (1주차 = 첫 번째 월요일)
            const targetMonday = new Date(firstMonday);
            targetMonday.setDate(firstMonday.getDate() + (weekNumber - 1) * 7);
            
            // 해당 주의 일요일 계산
            const targetSunday = new Date(targetMonday);
            targetSunday.setDate(targetMonday.getDate() + 6);
            
            return {
                type: 'weekly',
                year: year.toString(),
                month: month.toString().padStart(2, '0'),
                start_date: formatDate(targetMonday),
                end_date: formatDate(targetSunday),
                week_number: weekNumber,
                period_info: `${year}년 ${month}월 ${weekNumber}주차`
            };
        }
        
        throw new Error(`Unsupported report_period format: ${report_period}`); 
    } catch (error) {
        console.error('report_period 파싱 오류:', error);
        
        // 파싱 실패 시 현재 주차로 폴백
        const today = new Date();
        const monday = new Date(today);
        const day = today.getDay();
        monday.setDate(today.getDate() - ((day + 6) % 7));
        
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        
        return {
            type: 'weekly',
            year: today.getFullYear().toString(),
            month: (today.getMonth() + 1).toString().padStart(2, '0'),
            start_date: formatDate(monday),
            end_date: formatDate(sunday),
            week_number: 1,
            period_info: '현재 주차 (파싱 실패 폴백)'
        };
    }
}

// 날짜 포맷팅 함수
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}
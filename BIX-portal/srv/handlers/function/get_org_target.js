/**
 * 연간 목표 데이터
 * a_target_list = [
        '매출','마진액','공헌이익','BR (MM)','RoHC','BR (Cost)','Offshoring','DT매출'
        ,'Non-MM','SG&A','영업이익','전사영업이익','총액 인건비','인건비','투자비','경비'
 * ]
 */

module.exports = async function (req, year, a_target_list, type) {
    // cds 모듈을 통한 DB 커넥트
    const db = await cds.connect.to('db');

    // type 파마미터에 따른 target_type 설정
    const s_type = type === 'org' ? 'ccorg_cd' : type === 'sub' ? 'sub_company' : type.includes('account') ? 'biz_tp_account_cd' : 'dgtr_task_cd'
    if(a_target_list.includes('A02')){
        a_target_list.push('A01','A03')
    }
    
    let a_list = [...new Set(a_target_list.map(item => `'${item}'`))]
    
    const s_tag = req.data?.tag ?? 'C'

    const base_sql = type.includes('account') ? `
    select 
        biz_tp_account_cd as value,
        sort_order
    from common_account_view
    where 
        tag='${s_tag}'
    ` : `
        select 
            dgtr_task_cd as value,
            sort_order
        from common_dt_task_view
        where 
            tag='${s_tag}'
    `


    const target_sql = ['org','sub'].includes(type) ? `
    select 
        target_type_cd, target_cd, target_val, is_total_calc
    from common_annual_target
    where 
        target_type = '${s_type}'
        and year = '${year}'
        and target_cd in (${a_list})
    ` : `select
        target_type_cd,
        sub_target_type_cd as ccorg_cd,
        to_double(ifnull(target_val,0)) as target_val,
        ifnull(is_total_calc,false) as is_total_calc
    from common_annual_target
    where 
        target_type = '${s_type}'
        and year = '${year}'
        and target_cd in (${a_list})`

    const org_sql = `
    select
        * 
    from common_org_full_level_view 
    where 
        org_id is not null and team_id is null and org_tag = '${s_tag}' order by org_order asc`
    
    let [target_data, org_data, base_data] = await Promise.all([
        db.run(target_sql),
        db.run(org_sql),
        db.run(base_sql)
    ])
    
    if(org_data.length>0){
        org_data = org_data.map(obj => {
            return Object.fromEntries(
                Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
            )
        })
    }else{
        org_data= []
    }

    let a_tree = [];
    let o_look_up = [];
    let a_flat = []

    // 조직정보 데이터 컬럼 배열
    let a_org_keys = Object.keys(org_data[0] || [])
    
    /**
     * 하위조직 목표 합계 Function
     * @param {Object} a_data 
     * @param {String} s_target 
     * @returns 
     */
    function sum_target(a_data, s_target) {
        // 데이터의 전사기준 포함여부 = true일 경우 해당 목표값 return, 하위조직이 있을경우 function 실행
        if(a_data[`${s_target}_total_yn`]){
            a_data[`new_${s_target}`] = Math.floor(a_data[`new_${s_target}`]*100)/100; //소수점 2번째자리까지만 나타나게함
            if(a_data.children.length){
                a_data.children.forEach(child => {
                    sum_target(child, s_target);
                })
            }
            return Math.floor(a_data[`new_${s_target}`]*100)/100;
        }else if(!a_data[`${s_target}_total_yn`] && !!a_data.children.length){ // 데이터의 전사기준 포함여부 = false이고, 하위조직이 있을 경우 하위조직의 목표합계값 return
            a_data[`new_${s_target}`] = a_data.children.reduce((sum, child) => {
                return (Math.floor(sum*100) + Math.floor(sum_target(child, s_target)*100))/100; //소수점 2번째자리까지만 나타나게함
            }, 0);
            return a_data[`new_${s_target}`];
        }else{ // 데이터의 전사기준 포함여부 = false이고, 하위조직이 없을 경우 0 return
            return 0
        }
    }
    
    if(type === 'org'){ // 조직별 목표
        org_data.forEach(org => {
            const org_target = target_data.filter(target => target.TARGET_TYPE_CD === org.org_ccorg_cd)
            a_target_list.forEach(item => {
                // 조직 ccorg 코드로 filter된 데이터 중 필요한 목표값을 찾음
                const o_target = org_target.find(target => target.TARGET_CD === item);
    
                org[`${item}`] = Number(o_target?.TARGET_VAL ?? 0) // DB 목표 데이터
                org[`new_${item}`] = !!(o_target?.IS_TOTAL_CALC ?? false) ? Number(o_target?.TARGET_VAL ?? 0) : 0 // 데이터 변경여부 확인을 위해서 사용되는 컬럼
                org[`${item}_total_yn`] = !!(o_target?.IS_TOTAL_CALC ?? false) // 전사기준 포함여부
            })
            o_look_up[org.org_id] = { ...org, children: [] };
    
            // 조직의 부모조직이 있고, o_look_up에 부모조직 데이터가 있을 경우 해당 부모조직의 하위로 데이터 추가
            if (org.org_parent !== null && o_look_up[org.org_parent]) {
                o_look_up[org.org_parent].children.push(o_look_up[org.org_id]);
            }else { // 없을 경우 o_look_up에 추가
                a_tree.push(o_look_up[org.org_id]);
            }
        })
        
        // tree데이터를 하위조직 목표 합계 계산
        a_tree.forEach(data => {
            a_target_list.forEach(item => {
                sum_target(data, item)
            })
        })

        /**
         * tree데이터를 일반 배열로 변경하는 Function
         * @param {Object} a_data tree 데이터
         * @param {Array} a_flat 결과값을 담는 배열
         */
        function set_flat_data(a_data, a_flat) {
            let o_temp = {}
            a_target_list.forEach(item => {
                // 부문, 본부레벨일 경우 전사기준 포함여부가 false이거나, 변경여부를 확인하기 위한 데이터가 0일 경우 db데이터로 설정
                if((a_data.div_id || a_data.hdqt_id) && !a_data[`new_${item}`]){
                    a_data[`new_${item}`] = a_data[`${item}`]
                }
                
                o_temp[`${item}`] = Number(a_data[`new_${item}`])
            })
            // 마진율 계산
            if(a_target_list.includes('A02')){
                o_temp[`A02`] = a_data[`new_A01`] === 0 ? 0 : (Number(a_data[`new_A03`])/Number(a_data[`new_A01`])*100)
            }

            // 조직데이터 추가
            a_org_keys.forEach(key => {
                o_temp[`${key}`] = a_data[`${key}`]
            })
            // 결과값에 추가
            a_flat.push(o_temp)

            // 조직이 하위조직이 있을 경우 function실행
            if (!!a_data.children.length) {
                a_data.children.forEach(child => {
                    set_flat_data(child, a_flat)
                })
            }
        }
    
        // tree형태의 데이터를 flat데이터로 변경
        a_tree.forEach(data => {
            set_flat_data(data, a_flat)
        })
    
        return a_flat
    }else if(type === 'sub'){ // 자회사별 목표
        // 자회사별 목표값 정리
        let o_result = {};
        
        // Target데이터의 목표 대상의 코드(자회사 ccorg 코드)로 이루어진 배열 생성
        let a_target_cd = [...new Set(target_data.map(target => target.TARGET_TYPE_CD))]

        a_target_cd.forEach(target_cd => {
            o_result[`${target_cd}`]={}

            // 목표 대상의 코드에 맞는 조직 정보 찾음
            let o_type = org_data.find(data => data.org_ccorg_cd === target_cd)
            
            // 목표 데이터 중 자회사 ccorg 코드에 맞는 데이터 filter
            let a_target = target_data.filter(target => target.TARGET_TYPE_CD === target_cd)

            // 조직 정보 설장
            o_result[`${target_cd}`]['org_name'] = o_type?.org_name ?? target_cd
            o_result[`${target_cd}`][`ccorg_cd`] = target_cd
            
            // a_target_list에 있는 필요한 목표값 데이터만 설정
            a_target_list.forEach(item => {
                let o_item = a_target.find(target => item === target.TARGET_CD)
                o_result[`${target_cd}`][`${item}`] = Number(o_item?.TARGET_VAL ?? 0)
                o_result[`${target_cd}`][`${item}_total_yn`] = !!(o_item?.IS_TOTAL_CALC ?? false)
            })
            
            // 마진율 계산
            if(a_target_list.includes('A02')){
                o_result[`${target_cd}`][`A02`] = o_result[`${target_cd}`][`A01`] === 0 ? 0 : (Number(o_result[`${target_cd}`][`A03`])/Number(o_result[`${target_cd}`][`A01`])*100)
            }
        })
        
        // 객체 데이터를 배열로 변경
        let a_result = Object.values(o_result)

        return a_result
    }else {
        const a_base = [...new Set(base_data.map(item => item.VALUE))]
        org_data.forEach(org => {
            const org_target = target_data.filter(target => target.CCORG_CD === org.org_ccorg_cd)
            org_target.forEach(target => {
                org[`${target.TARGET_TYPE_CD}`] = target?.TARGET_VAL ?? 0
                org[`${target.TARGET_TYPE_CD}_total_yn`] = (target?.IS_TOTAL_CALC ?? 0) === 1 ? true : false
                org[`new_${target.TARGET_TYPE_CD}`] = org[`${target.TARGET_TYPE_CD}_total_yn`] ? (target?.TARGET_VAL ?? 0) : 0
            })
            o_look_up[org.org_id] = { ...org, children: [] };

            // 조직의 부모조직이 있고, o_look_up에 부모조직 데이터가 있을 경우 해당 부모조직의 하위로 데이터 추가
            if (org.org_parent !== null && o_look_up[org.org_parent]) {
                o_look_up[org.org_parent].children.push(o_look_up[org.org_id]);
            } else { // 없을 경우 o_look_up에 추가
                a_tree.push(o_look_up[org.org_id]);
            }
        })
        
        // tree데이터를 하위조직 목표 합계 계산
        a_tree.forEach(data => {
            a_base.forEach(base => {
                sum_target(data, base)
            })
        })
        
        /**
         * tree데이터를 일반 배열로 변경하는 Function
         * @param {Object} a_data tree 데이터
         * @param {Array} a_flat 결과값을 담는 배열
         */
        function set_flat_data(a_data, a_flat) {
            let o_temp = {}
            a_base.forEach(base => {
                // 부문, 본부레벨일 경우 전사기준 포함여부가 false이거나, 변경여부를 확인하기 위한 데이터가 0일 경우 db데이터로 설정
                if((a_data.div_id || a_data.hdqt_id) && !a_data[`new_${base}`]){
                    a_data[`new_${base}`] = a_data[`${base}`]
                }
                o_temp[`${base}`] = Number(a_data[`new_${base}`] ?? 0)
            })

            // 조직데이터 추가
            a_org_keys.forEach(key => {
                o_temp[`${key}`] = a_data[`${key}`]
            })
            // 결과값에 추가
            a_flat.push(o_temp)

            // 조직이 하위조직이 있을 경우 function실행
            if (!!a_data.children.length) {
                a_data.children.forEach(child => {
                    set_flat_data(child, a_flat)
                })
            }
        }
        
        // tree형태의 데이터를 flat데이터로 변경
        a_tree.forEach(data => {
            set_flat_data(data, a_flat)
        })
    
        return a_flat
    }
}
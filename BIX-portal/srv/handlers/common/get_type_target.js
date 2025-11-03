const get_org_descendant = require('../function/get_org_descendant');

module.exports = (srv) => {
    srv.on('get_type_target', async (req) => {
        try{

            let aRes = []

            //org:조직별, task: DT과제별, account: Account별, account_sale: Account(매출/마진), account_bau: Account(BAU)
            const {type,year} = req.data
            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            if(type === 'year'){
                let year_sql = `select distinct year from common_annual_target`
                const data = await db.run(year_sql)
                return data
            }else{
                let target_type = type === 'org' ? 'ccorg_cd' : type.includes('account') ? 'biz_tp_account_cd' : type.includes('dt') ? 'dgtr_task_cd' : 'sub_company'
                const target = db.entities('common').annual_target;
                const code_header = db.entities('common').code_header;
                const code_item = db.entities('common').code_item;
                const dt_task = db.entities('common').dt_task_view
                const account = db.entities('common').account_view
                const header_data = await SELECT.one.from(code_header).where({'category':'target_code'})
                const org_full_level = db.entities('common').org_full_level_view;
    
                const target_columns = ['target_cd','target_type_cd','ifnull(target_val,0) as target_val','ifnull(is_total_calc,false) as is_total_calc'];
                const target_where_conditions = {'year':year, 'target_type': target_type, 'target_cd':{'!=':'D01'}}
                const code_columns = ['value','name','sort_order'];
                const code_where_conditions = {'header_ID':header_data['ID']}
                const s_target_cd = type.includes('dt') ? `= 'B02'` : type.includes('sale') ? `= 'A01'` : type.includes('bau') ? `= 'B05'` : `<> 'D01'`
    
                const code_sql = type.includes('account') ? 
                `
                select 
                    biz_tp_account_cd as value,
                    biz_tp_account_nm as name,
                    sort_order
                from common_account_view
                where 
                    tag='C'
                ` : type.includes('dt') ? 
                `
                select 
                    dgtr_task_cd as value,
                    dgtr_task_nm as name,
                    sort_order
                from common_dt_task_view
                where 
                    tag='C'
                ` : `
                select 
                    value,
                    name,
                    sort_order
                from common_code_item
                where 
                    header_ID = (select ID from common_code_header where category = 'target_code')
                `
    
                const target_sql = `
                select
                    target_cd,
                    target_type_cd,
                    sub_target_type_cd,
                    to_double(ifnull(target_val,0)) as target_val,
                    ifnull(is_total_calc,false) as is_total_calc
                from common_annual_target
                where 
                    year = '${year}'
                    and target_type = '${target_type}'
                    and target_cd ${s_target_cd}
                `
                
                if(type !== 'sub'){
                    const [target_data,item_data,aOrgDescendant] = await Promise.all([
                        db.run(target_sql),
                        db.run(code_sql),
                        get_org_descendant(null, false), // 팀보다 상위 조직인 조직 데이터 반환(조직 구조를 팀보다 상위 조직으로)
                    ]);
                    
                    aOrgDescendant.forEach(function (oOrg) {
                        if(oOrg.team_id === null){
                            const aTarget = type === 'org'  ? target_data.filter(target => target.TARGET_TYPE_CD === oOrg.org_ccorg_cd) : target_data.filter(target => target.SUB_TARGET_TYPE_CD === oOrg.org_ccorg_cd);
                            
                            const o_data = { 
                                id: oOrg.org_id,
                                ccorg_cd: oOrg.org_ccorg_cd,
                                name: oOrg.org_name,
                                parent: oOrg.org_parent,
                                lv1_id: oOrg.lv1_id,
                                lv2_id: oOrg.lv2_id,
                                lv3_id: oOrg.lv3_id,
                                div_id: oOrg.div_id,
                                hdqt_id: oOrg.hdqt_id,
                                hierarchy_level: oOrg.hierarchy_level,
                                drill_state: oOrg.drill_state,
                                org_order: oOrg.org_order
                            }
                            item_data.forEach(item=>{
                                let o_target = type === 'org' ? aTarget.find(target => target.TARGET_CD === item.VALUE) : aTarget.find(target => target.TARGET_TYPE_CD === item.VALUE)
                                o_data[`${item.VALUE}_data`] =  item.VALUE === 'A02' ? 0 : Number(o_target?.TARGET_VAL ?? 0)
                                o_data[`new_${item.VALUE}_data`] =  item.VALUE === 'A02' ? 0 : Number(o_target?.TARGET_VAL ?? 0)
                                o_data[`total_t_${item.VALUE}_data`] =  item.VALUE === 'A02' ? 0 : Number(o_target?.TARGET_VAL ?? 0)
                                o_data[`total_f_${item.VALUE}_data`] =  item.VALUE === 'A02' ? 0 : Number(o_target?.TARGET_VAL ?? 0)
                                o_data[`${item.VALUE}_total_yn`] = (o_target?.IS_TOTAL_CALC??0) === 1 ? true : false
                                o_data[`new_${item.VALUE}_total_yn`] = (o_target?.IS_TOTAL_CALC??0) === 1 ? true : false
                            })
            
                            aRes.push(o_data)
                        }
                    });
                    
                    // 배열 데이터를 Tree 구조로 만드는 함수
                    function build_tree(a_data) {
                        let a_tree = [];
                        let o_look_up = [];
                        a_data.forEach(item => {
                            o_look_up[item.id] = { ...item, children: [] };
                        })
                        a_data.forEach(item => {
                            if (item.parent !== null && o_look_up[item.parent]) {
                                o_look_up[item.parent].children.push(o_look_up[item.id]);
                            } else {
                                a_tree.push(o_look_up[item.id]);
                            }
                        })
            
                        function sort_tree(a_data) {
                            a_data.sort((a, b) => a.org_order - b.org_order);
                            a_data.forEach(data => {
                                if (data.children.length > 0) {
                                    sort_tree(data.children);
                                }
                            })
                        }
                        
                        sort_tree(a_tree);
                        return a_tree;
                    }
                    
                    aRes = build_tree(aRes);
                }else if (type === 'sub'){
                    let o_result = {};
                    const [org_data, item_data, target_data] = await Promise.all([
                        SELECT.from(org_full_level).where({ org_id: { '!=': null }, team_id: null, org_tag: 'C' }).orderBy(`org_order`),
                        SELECT.from(code_item).columns(code_columns).where(code_where_conditions),
                        SELECT.from(target).columns(target_columns).where(target_where_conditions),
                    ]);
                    let target_org = [...new Set(target_data.map(target => target.target_type_cd))]
                    target_org.forEach(target => {
    
                        let o_org = org_data.find(org => org.org_ccorg_cd === target)
                        let a_target = target_data.filter(o_target => o_target.target_type_cd === target)
    
                        if(!o_result[`${target}`]){
                            o_result[`${target}`] = {
                                id: !!o_org ? o_org.org_id : target,
                                ccorg_cd: !!o_org ? o_org.org_ccorg_cd : target,
                                name: !!o_org ? o_org.org_name : target,
                            }
                        }
                        
                        item_data.forEach(o_item=>{
                            const o_filter_data = a_target.find(o_data => o_data.target_cd === o_item.value)
                            o_result[`${target}`][`${o_item.value}_data`] = o_item.value === 'A02' ? 0 : Number(o_filter_data?.['target_val'] ?? 0)
                            o_result[`${target}`][`${o_item.value}_total_yn`] = o_filter_data?.['is_total_calc']??false
                            o_result[`${target}`][`new_${o_item.value}_data`] = o_item.value === 'A02' ? 0 : Number(o_filter_data?.['target_val'] ?? 0)
                            o_result[`${target}`][`new_${o_item.value}_total_yn`] = o_filter_data?.['is_total_calc']??false
                        })
                    })
                    
                    let a_result = Object.values(o_result);
                    aRes.push(...a_result)
                }
    
                return aRes;
            }

        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true};
        } 
    })
};
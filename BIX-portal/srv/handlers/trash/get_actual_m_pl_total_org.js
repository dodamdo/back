module.exports = (srv) => {
    srv.on('get_actual_m_pl_total_org', async (req) => {
        try{

            // function 호출 리턴 객체
            const aRes = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            /**
             * pl.wideview_view [실적]
             * [부문/본부/팀 + 연월,금액] 팀,본부 단위의 프로젝트 실적비용 집계 뷰
             */
            const pl_view = db.entities('pl').wideview_view;
            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;

            // function 입력 파라미터
            const { year, month, org_id } = req.data;
            let date_where = { 'year' : year, 'month' : month };
            if(month === '12'){
                date_where = {'year' : year, 'month' : { '>=' : month }} ;
            }

            //조직정보 조회
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', "org_name", 'org_tp']).where({ 'org_id': org_id, 'org_tag' : 'C' });
            if (!orgInfo) return '조직 조회 실패';

            //조직 정보
            const org_col_nm = orgInfo.org_level+'_id';

            //pl 검색 조건
            const pl_col_list = ['src_type'];
            const pl_where_conditions = { src_type: { '!=': 'WA' }, ...date_where };
            const pl_where = org_col_nm === 'lv1_id' ? pl_where_conditions : { ...pl_where_conditions, [org_col_nm]: org_id };
            const pl_groupBy = ['src_type'];
            for (let i = 1; i <= 12; i++) {
                pl_col_list.push(`ifnull(sum(sale_m${i}_amt), 0) as m_${i}_sale`);
                pl_col_list.push(`ifnull(sum(margin_m${i}_amt), 0) as m_${i}_margin`);
            }

            //pl 검색
            const pl_data = await SELECT.from(pl_view).columns(pl_col_list).where(pl_where).groupBy(...pl_groupBy);

            //데이터 1차 선별
            const not_secured_pl = pl_data.find(pl => pl.src_type === 'D'),
                secured_pl = pl_data.filter(pl => pl.src_type !== 'D')

            //데이터 최종 구성
            let o_result = {}
            for (let i = 1; i <= 12; i++) {
                const i_month = Number(month);
                if (i <= i_month) {
                    o_result[`m_${i}_sale`] = secured_pl.reduce((iSum, oData) => iSum += oData[`m_${i}_sale`], 0);
                    o_result[`m_${i}_margin`] = secured_pl.reduce((iSum, oData) => iSum += oData[`m_${i}_margin`], 0);
                    o_result[`m_${i}_type`] = 'actual';
                } else {
                    o_result[`m_${i}_sale`] = (not_secured_pl?.[`m_${i}_sale`]??0) + secured_pl.reduce((iSum, oData) => iSum += oData[`m_${i}_sale`], 0);
                    o_result[`m_${i}_margin`] = (not_secured_pl?.[`m_${i}_margin`]??0) + secured_pl.reduce((iSum, oData) => iSum += oData[`m_${i}_margin`], 0);
                    o_result[`m_${i}_type`] = 'plan';
                }
                o_result[`m_${i}_margin_rate`] = o_result[`m_${i}_sale`] === 0 ? 0 : o_result[`m_${i}_margin`] / o_result[`m_${i}_sale`] * 100;
            }

            aRes.push(o_result);

            return aRes;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}
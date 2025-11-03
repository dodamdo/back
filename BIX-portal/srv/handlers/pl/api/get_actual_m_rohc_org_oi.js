const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_rohc = require('../../function/get_rohc');

module.exports = (srv) => {
    srv.on('get_actual_m_rohc_org_oi', async (req) => {
        try {
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            let oResult = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
            // srv .cds 에 using from 구문에 엔티티가 속한 db .cds 파일이 최소 한 번이라도 걸려있어야 db.entities 로 엔티티 인식가능
            // (서비스에 등록할 필요는 없음)
            /**
             * common.org_full_level_view [조직정보]
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id, org_tp } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo){return '조직 조회 실패';}
            if (orgInfo.lv3_ccorg_cd === '237100'){return [];} // cco 하위는 빈배열 반환

            // 조직 정보
            const org_col_nm = orgInfo.org_level + '_id';

            //조직 정보
            const org_col_nm_name = orgInfo['org_name'];
            let search_org, search_org_name, search_org_ccorg;
            if (org_col_nm === 'lv1_id' || org_col_nm === 'lv2_id' || org_col_nm === 'lv3_id') {
                search_org = 'div_id';
                search_org_name = 'div_name';
                search_org_ccorg = 'div_ccorg_cd';
            } else if (org_col_nm === 'div_id' || org_col_nm === 'hdqt_id') {
                search_org = 'hdqt_id';
                search_org_name = 'hdqt_name';
                search_org_ccorg = 'hdqt_ccorg_cd';
            } else { return []; }

            // DB 쿼리 실행 (병렬)
            const [rohc_data, org_query] = await Promise.all([
                get_rohc(req, orgInfo, 'actual_detail'),
                SELECT.from(org_full_level).where({ 'org_tag' : req.data?.tag })
            ]);

            //데이터가 비어있을 경우 빈배열 리턴
            if ((!rohc_data?.length ?? 0 ) === 0) {
                return [];
            }

            //조직 리스트 및 account 조직 리스트
            const org_list = [];
            org_query.forEach(data => {
                if (!org_list.find(data2 => data2.id === data[search_org]) && data[search_org]) {
                    const oTemp = {
                        id: data[search_org],
                        name: data[search_org_name],
                        ccorg: data[search_org_ccorg],
                        org_order: data['org_order']
                    };

                    if (org_col_nm === 'lv1_id' || org_col_nm === 'lv2_id') {
                        if (data['lv3_ccorg_cd'] !== '610000' && data.org_tp === 'delivery') {
                            org_list.push(oTemp);
                        }
                    } else {
                        org_list.push(oTemp);
                    };
                };
            });

            const org_data = [];
            org_list.forEach(data => {
                const o_rohc_data = rohc_data[0].rohc.find(o_data => o_data.ccorg_cd === data.ccorg);
                if (o_rohc_data) {
                    org_data.push({
                        "display_order": data.org_order,
                        "org_id": data.id,
                        "org_name": data.name,
                        "rohc": o_rohc_data?.CURR_SECURED_ROHC_AMT ?? 0
                    });
                }
            });

            //부문 검색시 합계로 부문 값을 보여줌
            if (org_col_nm === 'div_id') {
                const o_total = { "display_order": 0, "org_id": org_id, "org_name": org_col_nm_name, "rohc": rohc_data[0].total?.CURR_SECURED_ROHC_AMT ?? 0 };
                oResult.push(o_total);
            }
            oResult.push(...org_data);

            // display_order 순으로 최종 정렬
            const aSortFields = [
                { field: "display_order", order: "asc" }
            ];
            oResult = sort_array(oResult, aSortFields);

            return oResult;
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    });
}
const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_pipeline = require('../../function/get_pipeline');

module.exports = (srv) => {
  srv.on('get_ai_forecast_deal_pipeline', async (req) => {
    try{
      /**
       * 핸들러 초기에 권한체크
       */
      await check_ver_by_date(req);
            await check_user_auth(req);

      // function 호출 리턴 객체
      let aRes = [];

      // cds 모듈을 통한 DB 커넥트
      const db = await cds.connect.to('db');
      
      /**
       * common.org_full_level_view [조직정보]
       * 조직구조 테이블
       */
      const org_full_level = db.entities('common').org_full_level_view;
      /**
       * common.code_header [code 정보]
       */
      const code = db.entities('common').code_header;

      // function 입력 파라미터
      const { year, month, org_id, org_tp, version_month } = req.data;
      
      // 검색 월 첫째날, 마지막날 (현재 로직에서는 사용 안 함)

      /**
       * org_id 파라미터값으로 조직정보 조회
       */
      let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd','org_name']).where({'org_id': org_id, 'org_tag' : req.data?.tag});

      if (!orgInfo) return '조직 조회 실패';

      // 미확보 Deal Stage Code
      let a_not_secured_data = ['Lead', 'Identified', 'Validated', 'Qualified', 'Negotiated'];

      const [data, code_data] = await Promise.all([
        get_pipeline(req, orgInfo, 'total'),
        SELECT.from(code)
          .where({ category: "deal_stage_code" })
          .columns(header => { header.items(item => { item.value, item.sort_order }) }),
      ]);

      const o_rodr = data['deal'].find(o_data => o_data.id === 'total' && o_data.type === '수주'),
            o_sale = data['deal'].find(o_data => o_data.id === 'total' && o_data.type === '매출(확도 반영)'),
            o_cnt = data['deal'].find(o_data => o_data.id === 'total' && o_data.type === '건수')

      
      // Deal Stage item 데이터
      const a_code = code_data[0].items;

      let o_result = {};

      // 조직의 미확보 deal stage cd별 데이터 셋팅
      a_not_secured_data.forEach(stage => {
        let s_data_column = stage.toLowerCase().replace('-', '_').replace(' ', '_') + '_data';
        let o_code = a_code.find(cd => cd.value === stage);

        if (!o_result[s_data_column]) {
          o_result[s_data_column] = {
            deal_stage_cd: stage,
            sort_order: o_code?.sort_order ?? null,
            rodr_amt_sum: (o_rodr?.[`${s_data_column}`] ?? 0)/100000000,
            sale_amt_sum: (o_sale?.[`${s_data_column}`] ?? 0)/100000000,
            total_rodr_cnt: o_cnt?.[`${s_data_column}`] ?? 0
          };
        }
      });

      let a_result = Object.values(o_result);
      aRes.push(...a_result);

      // sort_order기준 오름차순으로 정렬
      let aSortFields = [{ field: "sort_order", order: "asc" }];

      aRes = sort_array(aRes,aSortFields)

      return aRes
    } catch(error) {
      console.error(error);
      return {code:error.code, message:error.message, isError: true};
    }
  });
};

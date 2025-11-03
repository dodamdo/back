const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const get_pipeline = require('../../function/get_pipeline');

module.exports = (srv) => {
  srv.on('get_ai_forecast_rodr_pipeline', async (req) => {
    try{
      /**
       * 핸들러 초기에 권한체크
       */
      await check_ver_by_date(req);
      await check_user_auth(req);

      // cds 모듈을 통한 DB 커넥트
      const db = await cds.connect.to('db');

      /**
       * common.org_full_level_view [조직정보]
       * 조직구조 테이블
       */
      const org_full_level = db.entities('common').org_full_level_view;

      // function 입력 파라미터
      const { year, month, org_id, org_tp, version_month } = req.data;

      /**
       * org_id 파라미터값으로 조직정보 조회
       */
      let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd','org_name']).where`org_id = ${org_id} and org_tag = ${req.data?.tag}`;

      if (!orgInfo) return '조직 조회 실패';

      const data = await get_pipeline(req,orgInfo,'total')

      let o_result = { order: {}, sale: {}, cnt: {} };

      const o_sale = data['rodr'].find(data => data.id === 'total' && data.type ==='매출(확도 반영)'),
            o_rodr = data['rodr'].find(data => data.id === 'total' && data.type ==='수주'),
            o_cnt = data['rodr'].find(data => data.id === 'total' && data.type ==='건수');

      const a_data_column = ['less100mil','100mil_500mil','500mil_1bil','1bil_3bil','3bil_5bil','5bil_10bil','more10bil'];

      a_data_column.forEach(key => {
        o_result.order[key] = (o_rodr?.[key] ?? 0) / 100000000
        o_result.sale[key] = (o_sale?.[key] ?? 0) / 100000000
        o_result.cnt[key] = (o_cnt?.[key] ?? 0)
      })

      return o_result

    } catch(error) {
      console.error(error);
      return {code:error.code, message:error.message, isError: true};
    }
  });
};

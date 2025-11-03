/**
 * @param {String} year 검색연도
 * @param {String} version_month 검색월
 * @param {String} s_type 유형 (디테일 조정전-detail_preadj, 디테일 조정후-detail_adj)
 * @returns {Array}
 */

module.exports = async function (req, s_type) {
    // 결과값
    const aResult = []
    // cds 모듈을 통한 DB 커넥트
    const db = await cds.connect.to('db');

    // function 입력 파라미터
    const year = req.data.year;
    const s_version_month = req.data.version_month;
    const last_year = (Number(year) - 1).toString();

    /**
     * ack 조직은 2025년 이전에는 자회사. 2025년부터는 모회사이므로 2025년 이전 자료 검색시에만 등장.
     * 조정 전: prj_no 마지막에 ADJ가 없는 값. 조정 후: 전체 값.
     * prj_no의 앞 3개 텍스트는 알파벳은 국가.
     * prj_no의 5번째 자리부터 6개 숫자는 ccorg_cd.
     * 
     * secured 값은 확보 값. 마감월 8월일 경우 1~8월 합한 값. src_type = D인 값은 사용 불가.
     * secured_total 값은 1~12월 합한 값.
     * 전년도 secured_total값은 전년도 목표 값으로 사용.
     * 현재 미사용 이므로 미작성. 확보 추정: not_secured. src_type = D인 값 중 마감월 8월일 경우 9~12월 합한 값. 
     * 현재 미사용 이므로 미작성. 추정: forecast. secured + not_secured
     */

    // 확보 매출(1~마감월)
    const secured_sale = 
        `CASE 
            WHEN ${s_version_month} = '01' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt),0))
            WHEN ${s_version_month} = '02' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt),0))
            WHEN ${s_version_month} = '03' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt),0))
            WHEN ${s_version_month} = '04' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt),0))
            WHEN ${s_version_month} = '05' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt),0))
            WHEN ${s_version_month} = '06' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt),0))
            WHEN ${s_version_month} = '07' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt),0))
            WHEN ${s_version_month} = '08' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt),0))
            WHEN ${s_version_month} = '09' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt),0))
            WHEN ${s_version_month} = '10' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt),0))
            WHEN ${s_version_month} = '11' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt+sale_m11_amt),0))
            WHEN ${s_version_month} = '12' AND src_type <> 'D' THEN to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt+sale_m11_amt+sale_m12_amt),0))
        END`;

    // 확보 마진(1~마감월)
    const secured_margin = 
        `CASE
            WHEN ${s_version_month} = '01' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt),0))
            WHEN ${s_version_month} = '02' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt),0))
            WHEN ${s_version_month} = '03' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt),0))
            WHEN ${s_version_month} = '04' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt),0))
            WHEN ${s_version_month} = '05' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt),0))
            WHEN ${s_version_month} = '06' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt),0))
            WHEN ${s_version_month} = '07' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt),0))
            WHEN ${s_version_month} = '08' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt),0))
            WHEN ${s_version_month} = '09' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt+margin_m9_amt),0))
            WHEN ${s_version_month} = '10' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt+margin_m9_amt+margin_m10_amt),0))
            WHEN ${s_version_month} = '11' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt+margin_m9_amt+margin_m10_amt+margin_m11_amt),0))
            WHEN ${s_version_month} = '12' AND src_type <> 'D' THEN to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt+margin_m9_amt+margin_m10_amt+margin_m11_amt+margin_m12_amt),0))
        END`;

    // 확보 마진율(1~마감월)
    const secured_margin_rate = 
        `CASE 
            WHEN ${s_version_month} = '01' AND src_type <> 'D' THEN 
                CASE WHEN sum(sale_m1_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt) / sum(sale_m1_amt),0)) END
            WHEN ${s_version_month} = '02' AND src_type <> 'D' THEN 
                CASE WHEN sum(sale_m1_amt+sale_m2_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt) / sum(sale_m1_amt+sale_m2_amt),0)) END  
            WHEN ${s_version_month} = '03' AND src_type <> 'D' THEN
                CASE WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt),0)) END 
            WHEN ${s_version_month} = '04' AND src_type <> 'D' THEN
                CASE WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt),0)) END 
            WHEN ${s_version_month} = '05' AND src_type <> 'D' THEN
                CASE WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt),0)) END 
            WHEN ${s_version_month} = '06' AND src_type <> 'D' THEN 
                CASE WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt),0)) END 
            WHEN ${s_version_month} = '07' AND src_type <> 'D' THEN 
                CASE WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt),0)) END 
            WHEN ${s_version_month} = '08' AND src_type <> 'D' THEN 
                CASE WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt),0)) END 
            WHEN ${s_version_month} = '09' AND src_type <> 'D' THEN 
                CASE WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt+margin_m9_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt),0)) END 
            WHEN ${s_version_month} = '10' AND src_type <> 'D' THEN 
                CASE WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt+margin_m9_amt+margin_m10_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt),0)) END 
            WHEN ${s_version_month} = '11' AND src_type <> 'D' THEN 
                CASE WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt+sale_m11_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt+margin_m9_amt+margin_m10_amt+margin_m11_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt+sale_m11_amt),0)) END 
            WHEN ${s_version_month} = '12' AND src_type <> 'D' THEN 
                CASE WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt+sale_m11_amt+sale_m12_amt) = 0 THEN 0 
                ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt+margin_m9_amt+margin_m10_amt+margin_m11_amt+margin_m12_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt+sale_m11_amt+sale_m12_amt),0)) END 
        END`;

    // 확보 전체 매출(1~12월)
    const secured_total_sale = 
        `CASE 
            WHEN src_type <> 'D' THEN 
            to_double(ifnull(sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt+sale_m11_amt+sale_m12_amt),0))
            ELSE 0 
        END`;

    // 확보 전체 마진(1~12월)
    const secured_total_margin = 
        `CASE WHEN src_type <> 'D' THEN 
            to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt+margin_m9_amt+margin_m10_amt+margin_m11_amt+margin_m12_amt),0))
            ELSE 0 
        END`;

    // 확보 전체 마진율(1~12월)
    const secured_total_margin_rate = 
        `CASE 
            WHEN sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt+sale_m11_amt+sale_m12_amt) = 0 AND src_type = 'D' THEN 0 
            ELSE to_double(ifnull(sum(margin_m1_amt+margin_m2_amt+margin_m3_amt+margin_m4_amt+margin_m5_amt+margin_m6_amt+margin_m7_amt+margin_m8_amt+margin_m9_amt+margin_m10_amt+margin_m11_amt+margin_m12_amt) / sum(sale_m1_amt+sale_m2_amt+sale_m3_amt+sale_m4_amt+sale_m5_amt+sale_m6_amt+sale_m7_amt+sale_m8_amt+sale_m9_amt+sale_m10_amt+sale_m11_amt+sale_m12_amt),0)) 
        END`;

    // 호출용 sql
    const sql = 
        `WITH last_data AS (SELECT
            SUBSTR(PRJ_NO, 0, 3) AS nation,
            ${secured_sale} AS LAST_SECURED_SALE,
            ${secured_margin} AS LAST_SECURED_MARGIN,
            ${secured_margin_rate} AS LAST_SECURED_MARGIN_RATE,
            ${secured_total_sale} AS LAST_SECURED_TOTAL_SALE,
            ${secured_total_margin} AS LAST_SECURED_TOTAL_MARGIN,
            ${secured_total_margin_rate} AS LAST_SECURED_TOTAL_MARGIN_RATE
        FROM
            SC_PL_WIDEVIEW_VIEW
        WHERE
            YEAR = ${last_year}
            AND ('${s_type}' NOT LIKE '%preadj' OR prj_no NOT LIKE '%ADJ')          
        GROUP BY SUBSTR(PRJ_NO, 0, 3), src_type),
        curr_Data AS (SELECT
            SUBSTR(PRJ_NO, 0, 3) AS nation,
            ${secured_sale} AS CURR_SECURED_SALE,
            ${secured_margin} AS CURR_SECURED_MARGIN,
            ${secured_margin_rate} AS CURR_SECURED_MARGIN_RATE,
            ${secured_total_sale} AS CURR_SECURED_TOTAL_SALE,
            ${secured_total_margin} AS CURR_SECURED_TOTAL_MARGIN,
            ${secured_total_margin_rate} AS CURR_SECURED_TOTAL_MARGIN_RATE
        FROM
            SC_PL_WIDEVIEW_VIEW
        WHERE
            (YEAR = ${year} AND ((to_integer(${s_version_month}) < 12 AND MONTH = ${s_version_month}) OR (to_integer(${s_version_month}) = 12 AND MONTH >= ${s_version_month})))
            AND ('${s_type}' NOT LIKE '%preadj' OR prj_no NOT LIKE '%ADJ')
        GROUP BY SUBSTR(PRJ_NO, 0, 3), src_type),
        last_total AS (SELECT
            'total' AS nation,
            ${secured_sale} AS LAST_SECURED_SALE,
            ${secured_margin} AS LAST_SECURED_MARGIN,
            ${secured_margin_rate} AS LAST_SECURED_MARGIN_RATE,
            ${secured_total_sale} AS LAST_SECURED_TOTAL_SALE,
            ${secured_total_margin} AS LAST_SECURED_TOTAL_MARGIN,
            ${secured_total_margin_rate} AS LAST_SECURED_TOTAL_MARGIN_RATE
        FROM
            SC_PL_WIDEVIEW_VIEW
        WHERE
            YEAR = ${last_year}
            AND ('${s_type}' NOT LIKE '%preadj' OR prj_no NOT LIKE '%ADJ')          
        GROUP BY src_type),
        curr_total AS (SELECT
            'total' AS nation,
            ${secured_sale} AS CURR_SECURED_SALE,
            ${secured_margin} AS CURR_SECURED_MARGIN,
            ${secured_margin_rate} AS CURR_SECURED_MARGIN_RATE,
            ${secured_total_sale} AS CURR_SECURED_TOTAL_SALE,
            ${secured_total_margin} AS CURR_SECURED_TOTAL_MARGIN,
            ${secured_total_margin_rate} AS CURR_SECURED_TOTAL_MARGIN_RATE
        FROM
            SC_PL_WIDEVIEW_VIEW
        WHERE
            (YEAR = ${year} AND ((to_integer(${s_version_month}) < 12 AND MONTH = ${s_version_month}) OR (to_integer(${s_version_month}) = 12 AND MONTH >= ${s_version_month})))
            AND ('${s_type}' NOT LIKE '%preadj' OR prj_no NOT LIKE '%ADJ')
        GROUP BY src_type)
        SELECT
            'total' AS nation,
            'total' AS ccorg_cd,
            '합계' AS org_name,
            '0' AS org_order,
            IFNULL(LAST.LAST_SECURED_SALE,0) AS LAST_SECURED_SALE,
            IFNULL(LAST.LAST_SECURED_MARGIN,0) AS LAST_SECURED_MARGIN,
            IFNULL(LAST.LAST_SECURED_MARGIN_RATE,0) AS LAST_SECURED_MARGIN_RATE,
            IFNULL(LAST.LAST_SECURED_TOTAL_SALE,0) AS last_sale_target,
            IFNULL(LAST.LAST_SECURED_TOTAL_MARGIN,0) AS last_margin_target,
            IFNULL(LAST.LAST_SECURED_TOTAL_MARGIN_RATE,0) AS last_margin_rate_target,
            IFNULL(CURR.CURR_SECURED_SALE,0) AS CURR_SECURED_SALE,
            IFNULL(CURR.CURR_SECURED_MARGIN,0) AS CURR_SECURED_MARGIN,
            IFNULL(CURR.CURR_SECURED_MARGIN_RATE,0) AS CURR_SECURED_MARGIN_RATE,
            IFNULL(CURR.CURR_SECURED_TOTAL_SALE,0) AS CURR_SECURED_TOTAL_SALE,
            IFNULL(CURR.CURR_SECURED_TOTAL_MARGIN,0) AS CURR_SECURED_TOTAL_MARGIN,
            IFNULL(CURR.CURR_SECURED_TOTAL_MARGIN_RATE,0) AS CURR_SECURED_TOTAL_MARGIN_RATE
        FROM
            SC_PL_WIDEVIEW_VIEW AS sc
            LEFT JOIN last_total AS last ON 0=0
            LEFT JOIN curr_total AS curr ON 0=0
        GROUP BY 
            LAST.LAST_SECURED_SALE, LAST.LAST_SECURED_MARGIN, LAST.LAST_SECURED_MARGIN_RATE, LAST.LAST_SECURED_TOTAL_SALE, LAST.LAST_SECURED_TOTAL_MARGIN, LAST.LAST_SECURED_TOTAL_MARGIN_RATE,
            CURR.CURR_SECURED_SALE, CURR.CURR_SECURED_MARGIN, CURR.CURR_SECURED_MARGIN_RATE, CURR.CURR_SECURED_TOTAL_SALE, CURR.CURR_SECURED_TOTAL_MARGIN, CURR.CURR_SECURED_TOTAL_MARGIN_RATE
        UNION ALL
        SELECT
            CASE 
                WHEN SUBSTR(sc.PRJ_NO, 0, 3) <> 'ACK' THEN SUBSTR(sc.PRJ_NO, 0, 3)
                WHEN SUBSTR(sc.PRJ_NO, 0, 3) = 'ACK' AND 2024 >= to_integer(${year}) THEN SUBSTR(sc.PRJ_NO, 0, 3) END 
            AS nation,
            CASE 
                WHEN SUBSTR(sc.PRJ_NO, 0, 3) <> 'ACK' THEN SUBSTR(sc.PRJ_NO, 5, 6)
                WHEN SUBSTR(sc.PRJ_NO, 0, 3) = 'ACK' AND 2024 >= to_integer(${year}) THEN SUBSTR(sc.PRJ_NO, 5, 6) END 
            AS ccorg_cd,
            CASE 
                WHEN SUBSTR(sc.PRJ_NO, 0, 3) = 'ATS' THEN 'ATS' 
                ELSE org.ORG_NAME END 
            AS org_name,
            CASE 
                WHEN SUBSTR(sc.PRJ_NO, 0, 3) = 'ACK' AND 2024 >= to_integer(${year}) THEN '9999999999999' 
                WHEN SUBSTR(sc.PRJ_NO, 0, 3) = 'ATS' THEN '9999999999998' 
                ELSE org.org_order END 
            AS org_order,
            IFNULL(LAST.LAST_SECURED_SALE,0) AS LAST_SECURED_SALE,
            IFNULL(LAST.LAST_SECURED_MARGIN,0) AS LAST_SECURED_MARGIN,
            IFNULL(LAST.LAST_SECURED_MARGIN_RATE,0) AS LAST_SECURED_MARGIN_RATE,
            IFNULL(LAST.LAST_SECURED_TOTAL_SALE,0) AS last_sale_target,
            IFNULL(LAST.LAST_SECURED_TOTAL_MARGIN,0) AS last_margin_target,
            IFNULL(LAST.LAST_SECURED_TOTAL_MARGIN_RATE,0) AS last_margin_rate_target,
            IFNULL(CURR.CURR_SECURED_SALE,0) AS CURR_SECURED_SALE,
            IFNULL(CURR.CURR_SECURED_MARGIN,0) AS CURR_SECURED_MARGIN,
            IFNULL(CURR.CURR_SECURED_MARGIN_RATE,0) AS CURR_SECURED_MARGIN_RATE,
            IFNULL(CURR.CURR_SECURED_TOTAL_SALE,0) AS CURR_SECURED_TOTAL_SALE,
            IFNULL(CURR.CURR_SECURED_TOTAL_MARGIN,0) AS CURR_SECURED_TOTAL_MARGIN,
            IFNULL(CURR.CURR_SECURED_TOTAL_MARGIN_RATE,0) AS CURR_SECURED_TOTAL_MARGIN_RATE
        FROM
            SC_PL_WIDEVIEW_VIEW AS sc
            LEFT JOIN last_data AS last ON SUBSTR(sc.PRJ_NO, 0, 3) = last.nation
            LEFT JOIN curr_data AS curr ON SUBSTR(sc.PRJ_NO, 0, 3) = curr.nation
            LEFT JOIN COMMON_ORG_FULL_LEVEL_VIEW AS org ON SUBSTR(sc.PRJ_NO, 5, 6) = org.ORG_CCORG_CD AND org.org_tag = '${req.data?.tag}'
        WHERE
            ('${s_type}' NOT LIKE '%preadj' OR prj_no NOT LIKE '%ADJ')
        GROUP BY SUBSTR(sc.PRJ_NO, 0, 3), SUBSTR(sc.PRJ_NO, 5, 6), 
            LAST.LAST_SECURED_SALE, LAST.LAST_SECURED_MARGIN, LAST.LAST_SECURED_MARGIN_RATE, LAST.LAST_SECURED_TOTAL_SALE, LAST.LAST_SECURED_TOTAL_MARGIN, LAST.LAST_SECURED_TOTAL_MARGIN_RATE,
            CURR.CURR_SECURED_SALE, CURR.CURR_SECURED_MARGIN, CURR.CURR_SECURED_MARGIN_RATE, CURR.CURR_SECURED_TOTAL_SALE, CURR.CURR_SECURED_TOTAL_MARGIN, CURR.CURR_SECURED_TOTAL_MARGIN_RATE, 
            org.ORG_NAME, org.org_order`;

    // sql 실행
    const a_sc_data = await db.run(sql);

    aResult.push(a_sc_data)
    return aResult;
}
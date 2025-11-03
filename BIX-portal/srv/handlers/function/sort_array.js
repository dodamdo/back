/**
 * 배열을 정렬하는 함수
 * @param {Array} aResult 정렬할 배열
 * @param {Array} aSortFields 정렬 필드 및 순서 정보
 * @returns {Array} 결과 배열
 */
module.exports = function (aResult, aSortFields) {
    aResult.sort((oItem1, oItem2) => {
        for (const { field, order } of aSortFields) {
            // 필드가 null일 때
            if (oItem1[field] === null && oItem2[field] !== null) return -1;
            if (oItem1[field] !== null && oItem2[field] === null) return 1;
            if (oItem1[field] === null && oItem2[field] === null) continue;

            if (typeof oItem1[field] === "string") {    // 문자일 때 localeCompare
                var iResult = oItem1[field].localeCompare(oItem2[field]);
            } else if (typeof oItem1[field] === "number") { // 숫자일 때
                var iResult = oItem1[field] - oItem2[field];
            }

            if (iResult !== 0) {
                return (order === "asc") ? iResult : -iResult;
            }
        }
        return 0;
    })

    return aResult
}
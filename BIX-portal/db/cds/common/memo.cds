using {
    cuid,
    managed
} from '@sap/cds/common';

namespace common;

/**
 * PL Menu - 메모장 테이블
 */
entity memo : cuid, managed {
        title       : String(100) @title: '제목';
        description : LargeString @title: '내용';
}

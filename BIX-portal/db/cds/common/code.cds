using {
    cuid,
    managed
} from '@sap/cds/common';

namespace common;

/**
 * 코드 헤더 테이블
 *
 * MASTER TABLE
 * [BIX 테이블]
 */
entity code_header : cuid, managed {
    category    : String(20) not null   @title: 'category';
    description : String(20) not null   @title: 'description';
    use_yn      : Boolean               @title: '사용여부';
    system_yn   : Boolean               @title: '시스템 사용여부';
    delete_yn   : Boolean default false @title: '삭제여부';
    items       : Composition of many code_item
                      on items.header = $self;
}

annotate code_header with {
    modifiedAt @odata.etag
}


/**
 * 코드 아이템 테이블
 *
 * MASTER TABLE
 * [BIX 테이블]
 */
entity code_item : cuid, managed {
    name              : String(50) not null   @title: 'text';
    value             : String(50) not null   @title: 'value';
    datatype          : String(20)            @title: 'datatype';
    value_opt1        : String(20)            @title: 'option1 value';
    value_opt1_detail : Association to one code_item
                            on  value_opt1_detail.value     = $self.value_opt1
                            and value_opt1_detail.header.ID = $self.header_opt1.ID;
    value_opt2        : String(20)            @title: 'option2 value';
    value_opt2_detail : Association to one code_item
                            on  value_opt2_detail.value     = $self.value_opt2
                            and value_opt2_detail.header.ID = $self.header_opt2.ID;
    sort_order        : Integer not null      @title: '정렬순서';
    memo              : String(100)           @title: 'memo';
    use_yn            : Boolean               @title: '사용여부';
    delete_yn         : Boolean default false @title: '삭제여부';
    header            : Association to one code_header;
    header_opt1       : Association to one code_header;
    header_opt2       : Association to one code_header;
}

annotate code_item with {
    modifiedAt @odata.etag
}

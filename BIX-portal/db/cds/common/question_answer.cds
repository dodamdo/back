using {
    cuid,
    managed
} from '@sap/cds/common';
using common.code_item as code_item from './code';

namespace common;

/**
 *  문의 테이블
 */
entity question_answer : cuid, managed {
    title       : String(100) not null                  @title: '제목';
    description : LargeString                           @title: '내용';
    category    : Association to one code_item not null @title: '유형'; //[use(이용 문의)/ error(오류 신고)/ suggest(서비스 제안)/ etc(기타)]
    reply       : Composition of many question_answer
                      on reply.Parent = $self
                                                        @title: '응답대상';
    Parent      : Association to question_answer;
    status      : Association to one code_item not null @title: '처리상태'; //[accept(답변대기)/complete(답변완료)]
    files       : Composition of many question_answer_file
                      on files.header = $self;
}

/**
 * 공통 question_answer 파일
 */
entity question_answer_file : cuid, managed {
    name    : String(50) not null   @title: '파일명';

    @Core.MediaType  : type
    content : LargeBinary not null  @title: '내용'  @stream;

    @Core.IsMediaType: true
    type    : String(200) not null  @title: '타입';
    size    : Integer not null      @title: '크기';
    url     : String(200)           @title: 'URL';
    header  : Association to one question_answer;
}

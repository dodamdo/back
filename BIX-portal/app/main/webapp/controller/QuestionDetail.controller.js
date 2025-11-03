sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/m/plugins/UploadSetwithTable",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/ui/core/Fragment",
    "sap/ui/core/format/DateFormat",
], (Controller, JSONModel, Modules, UploadSetwithTable, MessageToast, Filter, FilterOperator, Sorter, Fragment, DateFormat) => {
    "use strict";

    const CATEGORY_ID = "f1dbef89-5487-4683-8e98-765bf31becad"; // 문의 유형 = 이용 문의
    const STATUS_ID = "e857901f-b48f-4255-915d-6a45a6a3f168"; // 문의 상태  = 문의 접수

    return Controller.extend("bix.main.controller.QuestionDetail", {

        onInit() {
        },


        setInquiryForm: function (sId) {
            const oInquiryForm = this.byId('inquiryDetailForm')
            oInquiryForm.setBusy(true);
            this.setAnwserListFormBinding(sId);
            this.setUploadTable();
            oInquiryForm.setBusy(false);
        },

        setInquiryCreateForm: function (sId) {
            const oModel = this.getOwnerComponent().getModel('cm');
            const oInquiryForm = this.byId('inquiryDetailForm');
            const oTable = this.byId("uploadSetDetailTable");
            const oAnswerData = this.getView().getModel('answerTreeModel').getData();


            const oListBinding = oModel.bindList("/QuestionAnswer", undefined, undefined, undefined, {
                $$updateGroupId: "detailCreate",
                $expand: "files,category",
            })

            this.oContext = oListBinding.create({
                category_ID: CATEGORY_ID,  // 현재 문의한 유형 값
                status_ID: STATUS_ID, // 현재 문의 상태 (기본값 : 문의 접수)
                Parent_ID: oAnswerData[0].Parent_ID
            })
            oInquiryForm.setBindingContext(this.oContext, 'cm');


            // UploadSetTable 데이터 변경 시 발생하는 이벤트
            oTable.getBinding("rows").attachChange((oEvent) => {
                // 수정 상태일 때만 유효성 검사 활성화
                let isEdit = this.getView().getModel("uiInquiryPopupModel").getProperty("/edit");
                if (isEdit) {
                    this._checkValidation();
                }
            });

            // PropertyChange 이벤트 설정
            oModel.attachPropertyChange((oEvent) => {
                let oContext = oEvent.getParameters()["context"];
                let oBindingObject = oContext.getObject();

                // RTE는 값이 모델에 바로 반영되지 않으므로 Editor 자체에서 값을 가져옴
                let oEditor = this.byId("richTextEditorDetail")._oEditor;
                let sContent = oEditor.getContent();

                // 제목과 내용이 입력되어 있을 때 저장 버튼 활성화
                let isEnabled = !!oBindingObject.title?.trim() && !!sContent;
                this.getView().getModel("uiInquiryPopupModel").setProperty("/save", isEnabled);
            });
        },

        /**
         * 문의한 데이터의 답변 데이터 모델링
         * @param {*} sId 
         */
        setAnwserListFormBinding: async function (sId) {
            const oModel = this.getOwnerComponent().getModel('cm');

            const aFilter = new Filter([
                new Filter("Parent_ID", FilterOperator.EQ, sId),
                new Filter("ID", FilterOperator.EQ, sId)
            ], false);

            const oParam = {
                $expand: "files,category,status"
            }
            // 일단 시간 역순으로 가져옴 제목 앞에 'RE' 붙이는 데이터 가공을 위함
            const oSorter = new Sorter('createdAt', false);

            const oBindingData = await Modules.getBindListData(oModel, "/QuestionAnswer", null, oSorter, aFilter, oParam);

            let reDepth = 0;
            oBindingData.map((oItem) => {
                if (oItem.Parent_ID === null) {
                    reDepth = 0;
                } else {
                    reDepth++;
                    const sAdd = "RE:".repeat(reDepth);
                    oItem.title = sAdd + oItem.title;
                    if (reDepth % 2 !== 0) { // 홀수인 데이터 (답변) 답변완료 Text visible false 처리
                        oItem.Answer = true
                    }
                }
            });

            oBindingData.reverse(); // 가공 후 시간 순으로 재정렬
            this.getView().setModel(new JSONModel(oBindingData), 'answerTreeModel');
            this._setUiModel(oBindingData); // uiModel 설정
        },

        /**
        * Form UI 설정
        */
        _setUiModel: function (oData) {
            const oUiModel = this.getView().getModel('uiInquiryPopupModel');
            oUiModel.setProperty('/inquiryRead', oData.length > 1);// 답변이 한개이상 달리면 true
            oUiModel.setProperty('/view', 'QuestionDetail');
            oUiModel.setProperty('/titleText', '궁금한 점이 더 있으신가요?');
            oUiModel.setProperty('/save', true);
            oUiModel.setProperty('/uploadTable', false);
        },

        onInquirySave: async function () {
            const bConfirm = await Modules.messageBoxConfirm('information', '등록하시겠습니까?', '문의 등록');
            if (!bConfirm) return;
            const oModel = this.getOwnerComponent().getModel('cm');
            // 서버에 요청 전송
            oModel.submitBatch("detailCreate").then(
                // 등록 성공 시
                function () {
                    this.getView().setBusy(false);
                    MessageToast.show("등록이 완료되었습니다.");
                }.bind(this),
                // 등록 실패 시
                function () {
                    this.getView().setBusy(false);
                    oModel.resetChanges('detailCreate');
                    MessageToast.show("등록에 실패하였습니다.");
                }.bind(this)
            )
            this.onInquiryNavigate();
        },

        /**
         *  추가 문의 하기 버튼 클릭 시
         */
        onAddExtraInquiry: function () {
            const oUiModel = this.getView().getModel('uiInquiryPopupModel');
            oUiModel.setProperty('/inquiryCreateForm', true);
            oUiModel.setProperty('/save', false);
            oUiModel.setProperty('/titleText', '모두 답변드릴 준비가 되어 있어요!');
            this.setInquiryCreateForm(); //생성 폼 준비 함수 호출
        },

        /**
        *  라디오버튼 선택 이벤트
        */
        onRadioButtonSelect: function (oEvent) {
            const oRaidoButton = oEvent.getSource();
            const iIdx = oRaidoButton.getSelectedIndex();
            const oContext = oRaidoButton.getBinding('buttons').getContexts()[iIdx];
            const oData = oContext.getObject();
            const oCreatedContext = this.oContext;
            if (oCreatedContext) {
                oCreatedContext.setProperty('category_ID', oData.item_ID);
            }
        },
        /**
         * 팝오버 문의하기 상세페이지 파일 다운로드
         * @param {*} oEvent 
         */
        onDownloadFile: async function (oEvent) {
            //JSON 모델로 바인딩된 데이터를 이용하여 Odata 컨텍스트 다운로드 전달
            const oLink = /** @type {sap.m.Link} */ oEvent.getSource();
            const oDataModel = this.getOwnerComponent().getModel('cm');
            const oDownContext = oLink.getBindingContext('answerTreeModel');

            // JSON 모델 데이터 추출
            const oDownData = oDownContext.getObject();
            const sId = oDownData.ID;

            const aFile = await oDataModel.bindList(`/QuestionAnswerFile`);
            const aCtxFile = await aFile.requestContexts();
            // JSON 모델의 ID 값으로 OData 컨텍스트 추출
            const oCtx = aCtxFile.find(oCtx => oCtx.getObject().ID === oDownData.ID);

            const sNewUrl = this.formatFilePath(sId, oDownData.url);
            oCtx.setProperty("url", sNewUrl);
            oCtx.setProperty("type", oDownData.type);
            oCtx.setProperty("size", oDownData.size);

            this.oUploadPluginInstance.download(oCtx, true);
        },

        /**
         * 썸네일 파일 경로 Formatter
         * @param {String} sId 파일 타입
         * @param {String} sUrl 임시 URL
         */
        formatFilePath: function (sId, sUrl) {
            if (sId) {  // ID가 있는 경우 -> 기존 아이템의 경우 경로 지정
                return `/odata/v4/cm/QuestionAnswerFile('${sId}')/content`;
            } else {    // 임시 아이템의 경우 url 반환
                return sUrl;
            }
        },

        /**
         * 드래그 앤 드롭 dom으로 막기,actionsplaceholder 텍스트 변경
         */
        setUploadTable: function () {
            const oUploadSetTable = this.byId("uploadSetDetailTable");
            const oDomRef = oUploadSetTable.getDomRef();
            oUploadSetTable.getAggregation("noData").setProperty("description", "첨부파일이 없습니다.")

            //"dragenter", "dragover", "drop" 를 막아서 수정하기전 테이블에 파일첨부 방지
            if (oDomRef) {
                ["dragenter", "dragover", "drop"].forEach(eventName => {
                    oDomRef.addEventListener(eventName, e => {
                        e.preventDefault();
                        e.stopPropagation();
                        MessageToast.show("드래그앤드롭 불가");
                    }, true);
                })
            }
            //actionsplaceholder 텍스트 변경
            const oUploadButton = this.byId("uploadDetailButton");
            oUploadButton.mAggregations._actionButton.setProperty("buttonText", "업로드");

        },

        /**
         * 저장버튼 활성화를 위한 필수값 유효성 검사
         */
        _checkValidation: function () {
            // RTE는 값이 모델에 바로 반영되지 않으므로 Editor 자체에서 값을 가져옴
            let oEditor = this.byId("richTextEditorDetail")._oEditor;
            let sContent = oEditor.getContent();

            const sInquiryId = Fragment.createId('questionDialog', 'inquiryDetailForm');
            const oInquiryForm = this.byId(sInquiryId)

            const oContext = oInquiryForm.getBindingContext('cm');
            const sTitle = oContext?.getObject().title;

            // 제목과 내용이 입력되어 있을 때 저장 버튼 활성화
            let isEnabled = !!sTitle?.trim() && !!sContent?.trim();
            this.getView().getModel("uiInquiryPopupModel").setProperty("/save", isEnabled);
        },

        onAfterRendering: function () {
            const oUploadButton = this.byId("uploadDetailButton");
            oUploadButton.mAggregations._actionButton.addStyleClass("custom-inquiry-simpleForm-btn");
            oUploadButton.mAggregations._actionButton.setProperty("buttonText", "파일 찾기");
            oUploadButton.mAggregations._actionButton.setProperty("style", "Default");
            oUploadButton.mAggregations._actionButton.setProperty("style", "width : 120px");

        },

        /** RichTextEditor 플러그인 추가 설정
         * RichTextEditor Plugin (https://www.tiny.cloud/docs/tinymce/6/image/)
         * @param {Event} oEvent 
         */
        onBeforeEditorInit: function (oEvent) {
            let oRTE = /** @type {RichTextEditor} */ (oEvent.getSource());
            oRTE.setBusy(false);

            let oConfig = oEvent.getParameters()["configuration"];

            // 플러그인 추가
            oConfig.plugins.push("code", "image", "media", "emoticons", "fullscreen");

            // 툴바 순서 설정
            oConfig.toolbar = "fontsize forecolor backcolor | " + oConfig.toolbar;
            oConfig.toolbar += " | code image media emoticons fullscreen";

            // image 버튼에 File Picker 추가
            oConfig.file_picker_types = "image media";
            oConfig.file_picker_callback = (cb, value, meta) => {
                const input = document.createElement("input");
                input.setAttribute("type", "file");
                input.setAttribute("accept", "image/*");

                input.addEventListener("change", (e) => {
                    const file = e.target.files[0];

                    const reader = new FileReader();
                    reader.addEventListener("load", () => {
                        const id = "blobid" + (new Date()).getTime();
                        const blobCache = tinymce.activeEditor.editorUpload.blobCache;
                        const base64 = reader.result.split(",")[1];
                        const blobInfo = blobCache.create(id, file, base64);
                        blobCache.add(blobInfo);

                        cb(blobInfo.blobUri(), { title: file.name });
                    });

                    reader.readAsDataURL(file);
                });

                input.click();
            };

            // 기본 폰트 설정
            oConfig.content_style = "body {font-family:Montserrat,sans-serif; font-size:16px }";

            // Eidtor에서 동영상 재생 가능
            oConfig.media_live_embeds = true;
        },

        /**
        * RichTextEditor가 준비됐을 때 실행되는 이벤트
        * @param {Event} oEvent 
        */
        onEditorReady: function (oEvent) {
            let oRTE = /** @type {RichTextEditor} */ (oEvent.getSource());

            // Editor 내부에서 liveChange 설정
            let oApi = /** @type {Object} */ (oRTE.getNativeApi());
            oApi.on("input", (oEvent) => {
                let oModel = this.getOwnerComponent().getModel('cm');
                let oContext = this.byId("inquiryDetailForm").getBindingContext('cm');

                // 모델의 propertyChange 이벤트를 강제 실행
                oModel.firePropertyChange({ context: oContext });
            })

            oRTE.setBusy(false);
        },

        /**
        * 파일 업로드 성공 시 create 요청 생성
        * @param {Event} oEvent 
        */
        onUploadCompleted: async function (oEvent) {
            const oItem = oEvent.getParameter("item");
            const oFileObject = oItem.getFileObject();
            const sThumbnailUrl = URL.createObjectURL(oFileObject);
            const oUploadSetTable = this.byId('uploadSetDetailTable');
            const oListBinding = oUploadSetTable.getBinding("rows");
            //현재 row 갯수 설정

            const oFileReader = new FileReader();
            oFileReader.onload = function () {
                oListBinding.create({
                    name: oFileObject.name,
                    type: oFileObject.type === "" ?
                        oFileObject.name.split(".").pop().toLowerCase() : oFileObject.type,
                    size: oFileObject.size,
                    content: oFileReader.result.split(",")[1],  // base64 떼고 보냄
                    url: sThumbnailUrl,
                });

                const iCurrentRowCount = oListBinding.getContexts().length
                Modules.setVisibleRowCount(oUploadSetTable, iCurrentRowCount, this);

            }.bind(this);
            oFileReader.readAsDataURL(oFileObject);
            this.getView().getModel('uiInquiryPopupModel').setProperty('/uploadTable', true);
        },

        /**
         * 파일 삭제
         * @param {*} oEvent 
         */
        onDeleteSelectedFiles: async function (oEvent) {
            const bConfirm = await Modules.messageBoxConfirm('warning', '파일을 삭제하시겠습니까?', '파일 삭제');
            if (!bConfirm) return;

            // 아이템 삭제
            oEvent.getSource().getBindingContext('cm').delete();
            const oUploadSetTable = this.byId('uploadSetDetailTable');
            const iLength = oUploadSetTable.getBinding('rows').getLength();
            if (iLength === 0) { // 모든 데이터가 삭제되면 table 스타일 변경
                this.getView().getModel('uiInquiryPopupModel').setProperty('/uploadTable', false);
            }
            Modules.setVisibleRowCount(oUploadSetTable, iLength, this);
        },

        //플러그인 활성화
        onPluginActivated: function (oEvent) {
            this.oUploadPluginInstance = oEvent.getParameter("oPlugin");
        },

        //테이블에서 미리보기 기능 
        //플러그인 기능
        openPreview: function (oEvent) {
            const oSource = oEvent.getSource();
            const oBindingContext = oSource.getBindingContext('cm');
            if (oBindingContext && this.oUploadPluginInstance) {
                this.oUploadPluginInstance.openFilePreview(oBindingContext);
            }
        },

        /**
        *  문의상세  date Formatter
        * @param {String} sValue 2025. 10. 25. AM 09. 43. 03
        * @returns 
        */
        onDateFormat: function (sValue) {
            if (!sValue) return;
            const oDate = new Date(sValue);
            const oDateFormat = DateFormat.getDateTimeInstance({
                pattern: 'yyyy-mm-dd HH:mm:ss',
                UTC: true
            })
            return oDateFormat.format(oDate)
        },

        /**
         * 파일 사이즈 Formatter
         * @param {String} sFileType 파일 타입
         * @param {String} sFileName 파일명
         * @returns {String} 아이콘 반환 
         */
        formatFileIconSrc: function (sFileType, sFileName) {
            // 이미지일 때 파일 아이콘 null 반환
            if (sFileType?.includes("image")) return null;

            return UploadSetwithTable.getIconForFileType(sFileType, sFileName);
        },

        /**
         * 파일 사이즈 Formatter
         * @param {String} sFileSize 파일 크기
         * @returns {String}
         */
        formatFileSize: function (sFileSize) {
            if (sFileSize) {
                // 콤마 제거
                let iFileSize = parseInt(sFileSize.replaceAll(",", ""));
                return UploadSetwithTable.getFileSizeWithUnits(iFileSize);
            }
        },

        /**
         * 파일 썸네일 이미지 Visible Formatter
         * @param {String} sFileType 파일 유형
         * @returns {Boolean}
         */
        formatImageVisible: function (sFileType) {
            // 파일 타입에 image가 포함되어 있으면 true 반환
            return sFileType?.includes("image");
        },

        /**
         * 파일 썸네일 아이콘 Visible Formatter
         * @param {String} sFileType 파일 유형
         * @returns {Boolean}
         */
        formatIconVisible: function (sFileType) {
            // 파일 타입에 image가 포함되어 있으면 false 반환
            return !sFileType?.includes("image");
        },

        onInquiryNavigate: function () {
            const oUiModel = this.getView().getModel('uiInquiryPopupModel')
            oUiModel.setProperty('/view', 'QuestionTable');
            oUiModel.setProperty('/titleText', '무엇을 문의하고 싶으신가요?');
            oUiModel.setProperty('/inquiryCreateForm', false);

            // 문의 테이블 리프레쉬
            const oAppControl = this.getOwnerComponent().getRootControl().getController();
            oAppControl._bindInquiryTable();
        },

        onInquiryButton: function (oEvent, sFlag) {
            if (sFlag === 'edit') {
                return this.getView().getModel("uiInquiryPopupModel").setProperty("/edit", true);
                // //수정할경우 첨부파일 visible true전환
                // this.byId("uploadSetTable").setVisible(true);
                // this.byId("uploadText").setVisible(true);
            }
            if (sFlag === 'save') {
                return
            }
            if (sFlag === 'cancel') {
                return this.getView().getModel("uiInquiryPopupModel").setProperty("/edit", false);
            }
            if (sFlag === 'delete') {
                return
            }
        },

    });
});
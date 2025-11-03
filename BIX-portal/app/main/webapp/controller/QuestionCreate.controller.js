sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/m/MessageToast",
    "sap/m/plugins/UploadSetwithTable",
], (Controller, JSONModel, Modules, MessageToast, UploadSetwithTable) => {
    "use strict";

    /**
    * @typedef {sap.ui.base.Event} Event
    * @typedef {sap.ui.model.json.JSONModel} JSONModel
    * @typedef {sap.ui.richtexteditor.RichTextEditor} RichTextEditor
    */
    return Controller.extend("bix.main.controller.QuestionCreate", {

        onInit: function () {
            this._setCodeItemModel();
        },

        setInquiryForm: function () {
            const oInquiryForm = this.byId('inquiryCreateForm');
            oInquiryForm.setBusy(true);

            const oModel = this.getOwnerComponent().getModel('cm');
            const oUiModel = this.getView().getModel('uiInquiryPopupModel');
            const oListBinding = oModel.bindList("/QuestionAnswer", undefined, undefined, undefined, {
                $$updateGroupId: "create",
                $expand: "files,category",
            })

            this.oContext = oListBinding.create({
                category_ID: this.CATEGORY_ID,  // 현재 문의 유형 기본값 설정 ('이용 문의')
                status_ID: this.STATUS_WAITING, // 현재 문의 상태 (기본값 : 답변 대기)
                Parnet_ID: null
            })
            oInquiryForm.setBindingContext(this.oContext, 'cm');

            //첨부파일 선택에 따른 다운로드,삭제 버튼 활성 비활성화
            const oTable = this.byId("uploadSetCreateTable");
            oTable.attachRowSelectionChange(() => {
                const aContexts = oTable.getSelectedIndices();
                const isSelection = aContexts.length > 0;
                this.byId("deleteButton").setEnabled(isSelection);
            })

            // PropertyChange 이벤트 설정 
            //livechange 같은 기능 모델데이터 변경감지
            oModel.attachPropertyChange((oEvent) => {
                let oContext = oEvent.getParameters()["context"];
                let oBindingObject = oContext.getObject();

                // RTE는 값이 모델에 바로 반영되지 않으므로 Editor 자체에서 값을 가져옴
                let oEditor = this.byId("richTextEditorCreate")._oEditor;
                let sContent = oEditor.getContent();

                // 제목과 내용이 입력되어 있을 때 저장 버튼 활성화
                let isEnabled = !!oBindingObject.title?.trim() && !!sContent;
                oUiModel.setProperty("/save", isEnabled);
            });

            this._setUiModel(); // uiModel 설정

            oInquiryForm.setBusy(false);
        },
        /**
         *  문의 생성을 위한 코드 값 모델 바인딩
         */
        _setCodeItemModel: async function () {
            const oModel = this.getOwnerComponent().getModel('cm');
            const oCodeStatusData = await Modules.getBindListData(oModel, "/GetCodeItemView(category='inquiry_status')/Set");
            const oCodeTypeData = await Modules.getBindListData(oModel, "/GetCodeItemView(category='inquiry_type')/Set");

            oCodeStatusData.forEach(oItem => {
                if (oItem.name === '답변 대기') {
                    this.STATUS_WAITING = oItem.Item_ID;
                }
            })
            oCodeTypeData.find(oItem => {
                if (oItem.name === '이용 문의') {
                    this.CATEGORY_ID = oItem.Item_ID;
                }
            })
        },

        onInquirySave: async function () {
            const bConfirm = await Modules.messageBoxConfirm('information', '등록하시겠습니까?', '문의 등록');
            if (!bConfirm) return;
            const oModel = this.getOwnerComponent().getModel('cm');
            // 서버에 요청 전송
            oModel.submitBatch("create").then(
                // 등록 성공 시
                function () {
                    this.getView().setBusy(false);
                    MessageToast.show("등록이 완료되었습니다.");
                    this.onInquiryNavigate();
                }.bind(this),
                // 등록 실패 시
                function () {
                    this.getView().setBusy(false);
                    oModel.resetChanges('create');
                    MessageToast.show("등록에 실패하였습니다.");
                    this.onInquiryNavigate();
                }.bind(this)
            )
            this.getView().getModel('uiInquiryPopupModel').setProperty('/view', 'QuestionTable');
        },

        /**
         * Form UI 설정
         */
        _setUiModel: function () {
            const oUiModel = this.getView().getModel('uiInquiryPopupModel');
            oUiModel.setProperty('/titleText', '모두 답변드릴 준비가 되어 있어요!');
            oUiModel.setProperty('/view', 'QuestionCreate');
            oUiModel.setProperty('/save', false);
            oUiModel.setProperty('/uiInquiryPopupModel', false);
            oUiModel.setProperty('/uploadTable', false);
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
                let oContext = this.byId("inquiryCreateForm").getBindingContext('cm');

                // 모델의 propertyChange 이벤트를 강제 실행
                oModel.firePropertyChange({ context: oContext });
            })

            oRTE.setBusy(false);
        },

        /**
         * 파일 업로드 요청 진행 함수
         * @param {*} oEvent 
         */
        onUploadCompleted: async function (oEvent) {
            const oItem = oEvent.getParameter("item");
            const oFileObject = oItem.getFileObject();
            const sThumbnailUrl = URL.createObjectURL(oFileObject);
            const oUploadSetTable = this.byId('uploadSetCreateTable');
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

        onAfterRendering: function () {
            const oUploadButton = this.byId("uploadCreateButton");
            const oUploadSetTable = this.byId('uploadSetCreateTable');

            oUploadButton.mAggregations._actionButton.addStyleClass("custom-inquiry-simpleForm-btn");
            oUploadButton.mAggregations._actionButton.setProperty("buttonText", "파일 찾기");
            oUploadButton.mAggregations._actionButton.setProperty("style", "Default");
            oUploadButton.mAggregations._actionButton.setProperty("style", "width : 120px");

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

            const oContext = this.byId("inquiryDetailForm").getBindingContext('cm');
            const sTitle = oContext?.getObject().title;

            // 제목과 내용이 입력되어 있을 때 저장 버튼 활성화
            let isEnabled = !!sTitle?.trim() && !!sContent?.trim();
            this.getView().getModel("uiInquiryPopupModel").setProperty("/save", isEnabled);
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
            const oUploadSetTable = this.byId('uploadSetCreateTable');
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
            const oUiModel = this.getView().getModel('uiInquiryPopupModel');
            oUiModel.setProperty('/view', 'QuestionTable');
            oUiModel.setProperty('/titleText', '무엇을 문의하고 싶으신가요?');
            oUiModel.setProperty('/inquiryCreateForm', false);

            // 문의 테이블 리프레쉬
            const oAppControl = this.getOwnerComponent().getRootControl().getController();
            oAppControl._bindInquiryTable();
        },
    });
});
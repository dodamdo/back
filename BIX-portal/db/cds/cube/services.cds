namespace cube;

using { cube.Dim_Account, cube.Dim_Customer, cube.Dim_Org, cube.Dim_Project,
        cube.Dim_Dt_Task, cube.Dim_Deal_Stage, cube.Dim_Biz_Domain, 
        cube.Dim_Biz_Opp, cube.Dim_Date, cube.Dim_Cls_Rsn} from './dimensions';

using { cube.Fact_Revenue_Actual_Monthly
        //, cube.Fact_Revenue_Forecast_Monthly
        //, cube.Fact_Dt_Task_Target
        //, cube.Fact_Org_Target
        //, cube.Fact_Account_Target
      } from './facts';

using { cube.Bridge_Project_Bd } from './bridges';

/**
 * OLAP 큐브 서비스
 */
service CubeService { 
    // 차원 테이블
    entity Accounts as projection on Dim_Account;
    entity Customers as projection on Dim_Customer;
    entity Organizations as projection on Dim_Org;
    entity Projects as projection on Dim_Project;
    entity DtTasks as projection on Dim_Dt_Task;
    entity DealStages as projection on Dim_Deal_Stage;
    entity BizDomains as projection on Dim_Biz_Domain;
    entity BizOpps as projection on Dim_Biz_Opp;
    entity Dates as projection on Dim_Date;
    entity CloseReasons as projection on Dim_Cls_Rsn;
    
    // 팩트 테이블
    // entity RevenueActualFacts as projection on Fact_Revenue_Actual_Monthly;
    // entity RevenueForecastFacts as projection on Fact_Revenue_Forecast_Monthly;
    // entity DtTaskTargets as projection on Fact_Dt_Task_Target;
    // entity OrgTargets as projection on Fact_Org_Target;
    // entity AccountTargets as projection on Fact_Account_Target;
    
    // 브릿지 테이블
    entity ProjectBdBridge as projection on Bridge_Project_Bd;
}
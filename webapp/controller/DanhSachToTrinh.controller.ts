import Base from "./Base.controller";
import type FilterBar from "sap/ui/comp/filterbar/FilterBar";
import type Button from "sap/m/Button";
import MessageToast from "sap/m/MessageToast";
import JSONModel from "sap/ui/model/json/JSONModel";
import { ValueState } from "sap/ui/core/library";
import { SortOrder as SortOrder } from "sap/ui/core/library";
import type Column from "sap/m/Column";
import type View from "sap/ui/core/mvc/View";
import type Router from "sap/ui/core/routing/Router";
import type Table from "sap/ui/table/Table";
import type DynamicPage from "sap/f/DynamicPage";
import type { Route$MatchedEvent } from "sap/ui/core/routing/Route";
import type ODataModel from "sap/ui/model/odata/v2/ODataModel";
import type { ODataError, ODataResponse, ODataResponses } from "base/types/odata";
import type { FieldValueHelpItem, DanhSachToTrinhItem } from "base/types/pages/main";
import type { FilterPayload } from "base/types/filter";
import type FilterGroupItem from "sap/ui/comp/filterbar/FilterGroupItem";
import type Input from "sap/m/Input";
import type TextArea from "sap/m/TextArea";
import type MultiInput from "sap/m/MultiInput";
import type DatePicker from "sap/m/DatePicker";
import type TimePicker from "sap/m/TimePicker";
import type Select from "sap/m/Select";
import type ComboBox from "sap/m/ComboBox";
import type MultiComboBox from "sap/m/MultiComboBox";
import Token from "sap/m/Token";
import type { FilterBar$FilterChangeEvent } from "sap/ui/comp/filterbar/FilterBar";
import type { Dict } from "base/types/utils";

/**
 * @namespace base.controller
 */
export default class DanhSachToTrinh extends Base {
  private view: View;
  private router: Router;
  private table: Table;
  private layout: DynamicPage;

  // Filters
  private filterBar: FilterBar;

  // #region Hàm khởi tạo
  public override onInit(): void {
    this.ThayDoiTenButton();

    const path = sap.ui.require.toUrl("base/localService/mockdata/DanhSachToTrinh.json");
    const model = new JSONModel(path);

    this.setModel(model, "dulieu");

    // Filter Bar
    this.view = <View>this.getView();
    this.router = this.getRouter();
    this.table = this.getControlById<Table>("persoTable");
    this.layout = this.getControlById<DynamicPage>("dynamicPage");

    this.setModel(
      new JSONModel({
        rows: [],
        selectedIndices: [],
      }),
      "table"
    );

    this.setModel(
      new JSONModel({
        Status: [],
        LoaiToTrinh: [],
      }),
      "master"
    );

    // Filters
    this.filterBar = this.getControlById<FilterBar>("filterBar");

    // Filter initialize
    this.filterBar.registerFetchData(this.fetchData);
    this.filterBar.registerApplyData(this.applyData);
    this.filterBar.registerGetFiltersWithValues(this.getFiltersWithValues);

    // Router
    this.router.getRoute("RouteMain")?.attachMatched(this.onObjectMatched);
  }
  // #endregion

  // #region Hàm thay đổi tên ở button
  private ThayDoiTenButton(): void {
    const filterBar = this.getControlById<FilterBar>("filterBar");

    if (filterBar) {
      filterBar.addEventDelegate({
        onAfterRendering: function () {
          // 🔹 Lấy toàn bộ phần tử con được render bên trong FilterBar
          const allControls = filterBar.findAggregatedObjects(true);
          // 🔹 Tìm button có text "Go"
          const goButton = <Button>allControls.find((ctrl: any) => ctrl?.getText && ctrl.getText() === "Go");
          const adaptButton = <Button>(
            allControls.find((ctrl: any) => ctrl?.getText && ctrl.getText() === "Adapt Filters")
          );

          if (goButton) {
            goButton.setText("Search");
            goButton.setIcon("sap-icon://search");
          }

          if (adaptButton) {
            adaptButton.setIcon("sap-icon://filter-facets");
          }
        },
      });
    }
  }
  // #endregion

  // #region format trạng thái
  public formatStatusText(statusKey: string): string {
    const map: Record<string, string> = {
      "01": "Đang xử lý",
      "02": "Đã xử lý",
    };

    return map[statusKey] ?? statusKey;
  }

  public formatStatusIcon(statusKey: string): string {
    const map: Record<string, string> = {
      "01": "sap-icon://in-progress",
      "02": "sap-icon://accept",
    };

    return map[statusKey] ?? "";
  }

  public formatStatusState(statusKey: string): ValueState {
    const map: Record<string, ValueState> = {
      "01": ValueState.Warning,
      "02": ValueState.Success,
    };

    return map[statusKey] ?? ValueState.None;
  }
  // #endregion

  // #region Sắp xếp tăng
  public sortTang(): void {
    const table = this.getControlById<any>("persoTable");
    const MaToTrinhColumn = this.getControlById<Column>("MaToTrinh");

    table.sort(MaToTrinhColumn, SortOrder.Ascending, false);
  }
  // #endregion

  // #region Sắp xếp giảm
  public sortGiam(): void {
    const table = this.getControlById<any>("persoTable");
    const MaToTrinhColumn = this.getControlById<Column>("MaToTrinh");

    table.sort(MaToTrinhColumn, SortOrder.Descending, false);
  }
  // #endregion

  // #region Xử lý thêm tờ trình
  public onOpenCreateRequest(): void {
    MessageToast.show("Đã click vào thêm tờ trình!");
  }
  // #endregion

  // #region Filter Bar Functions
  // #region Lifecycle hook được gọi sau khi View đã render xong.
  public override onAfterRendering(): void | undefined {}

  public override onExit(): void | undefined {
    this.router.getRoute("RouteMain")?.detachMatched(this.onObjectMatched);
  }
  // #endregion

  // #region Callback được gọi khi route "RouteMain" được matched.
  private onObjectMatched = (event: Route$MatchedEvent) => {
    this.getMetadataLoaded()
      .then(() => this.onGetMasterData())
      .then(() => {
        this.filterBar.fireSearch();
      })
      .catch((error) => {
        console.log(error);
      })
      .finally(() => {
        // loading off
      });
  };
  // #endregion

  // #region Master data
  private async onGetMasterData() {
    return new Promise((resolve, reject) => {
      const oDataModel = this.getModel<ODataModel>();
      const masterModel = this.getModel("master");

      oDataModel.read("/FieldValueHelpSet", {
        success: (response: ODataResponse<FieldValueHelpItem[]>) => {
          console.log("Raw FieldValueHelpSet data:", response.results);

          const status: FieldValueHelpItem[] = [];
          const loaiToTrinh: FieldValueHelpItem[] = [];

          response.results.forEach((item) => {
            switch (item.FieldName) {
              case "Status": {
                status.push(item);
                break;
              }
              case "LoaiToTrinh": {
                loaiToTrinh.push(item);
                break;
              }
              default:
                break;
            }
          });

          masterModel.setProperty("/Status", status);
          masterModel.setProperty("/LoaiToTrinh", loaiToTrinh);

          console.log("Master data loaded:", masterModel.getData());

          resolve(true);
        },
        error: (error: ODataError) => {
          reject(error);
        },
      });
    });
  }
  // #endregion Master data

  // #region Lấy các giá trị trường để tạo biến thể bộ lọc mới
  private fetchData = () => {
    return this.filterBar.getAllFilterItems(false).reduce<FilterPayload[]>((acc, item: FilterGroupItem) => {
      const control = item.getControl();
      const groupName = item.getGroupName();
      const fieldName = item.getName();

      if (control) {
        let fieldData: string | string[] = "";

        switch (true) {
          case this.isControl<Input>(control, "sap.m.Input"):
          case this.isControl<TextArea>(control, "sap.m.TextArea"): {
            fieldData = control.getValue();

            break;
          }
          case this.isControl<MultiInput>(control, "sap.m.MultiInput"): {
            fieldData = control.getTokens().map((token) => token.getKey());

            break;
          }
          case this.isControl<DatePicker>(control, "sap.m.DatePicker"):
          case this.isControl<TimePicker>(control, "sap.m.TimePicker"): {
            fieldData = control.getValue();

            break;
          }
          case this.isControl<Select>(control, "sap.m.Select"):
          case this.isControl<ComboBox>(control, "sap.m.ComboBox"): {
            fieldData = control.getSelectedKey();

            break;
          }
          case this.isControl<MultiComboBox>(control, "sap.m.MultiComboBox"): {
            fieldData = control.getSelectedKeys();

            break;
          }
          default:
            break;
        }

        acc.push({
          groupName,
          fieldName,
          fieldData,
        });
      }

      return acc;
    }, []);
  };
  // #endregion

  // #region Áp dụng các giá trị trường từ biến thể bộ lọc
  private applyData = (data: unknown) => {
    (<FilterPayload[]>data).forEach((item) => {
      const { groupName, fieldName, fieldData } = item;

      const control = this.filterBar.determineControlByName(fieldName, groupName);

      switch (true) {
        case this.isControl<Input>(control, "sap.m.Input"):
        case this.isControl<TextArea>(control, "sap.m.TextArea"): {
          control.setValue(<string>fieldData);

          break;
        }
        case this.isControl<MultiInput>(control, "sap.m.MultiInput"): {
          const tokens = (<string[]>fieldData).map((key) => new Token({ key, text: key }));

          control.setTokens(tokens);

          break;
        }
        case this.isControl<DatePicker>(control, "sap.m.DatePicker"):
        case this.isControl<TimePicker>(control, "sap.m.TimePicker"): {
          control.setValue(<string>fieldData);

          break;
        }
        case this.isControl<Select>(control, "sap.m.Select"):
        case this.isControl<ComboBox>(control, "sap.m.ComboBox"): {
          control.setSelectedKey(<string>fieldData);

          break;
        }
        case this.isControl<MultiComboBox>(control, "sap.m.MultiComboBox"): {
          control.setSelectedKeys(<string[]>fieldData);

          break;
        }
        default:
          break;
      }
    });
  };
  // #endregion

  // #region Lấy các bộ lọc có giá trị để hiển thị trong nhãn
  private getFiltersWithValues = () => {
    return this.filterBar.getFilterGroupItems().reduce<FilterGroupItem[]>((acc, item) => {
      const control = item.getControl();

      if (control) {
        switch (true) {
          case this.isControl<Input>(control, "sap.m.Input"):
          case this.isControl<TextArea>(control, "sap.m.TextArea"): {
            const value = control.getValue();

            if (value) {
              acc.push(item);
            }

            break;
          }
          case this.isControl<MultiInput>(control, "sap.m.MultiInput"): {
            const tokens = control.getTokens();

            if (tokens.length) {
              acc.push(item);
            }

            break;
          }
          case this.isControl<DatePicker>(control, "sap.m.DatePicker"):
          case this.isControl<TimePicker>(control, "sap.m.TimePicker"): {
            const value = control.getValue();

            if (value) {
              acc.push(item);
            }

            break;
          }
          case this.isControl<Select>(control, "sap.m.Select"):
          case this.isControl<ComboBox>(control, "sap.m.ComboBox"): {
            const value = control.getSelectedKey();

            if (value) {
              acc.push(item);
            }

            break;
          }
          case this.isControl<MultiComboBox>(control, "sap.m.MultiComboBox"): {
            const keys = control.getSelectedKeys();

            if (keys.length) {
              acc.push(item);
            }

            break;
          }
          default:
            break;
        }
      }

      return acc;
    }, []);
  };
  // #endregion

  // #region Xử lý sự kiện khi người dùng thay đổi giá trị trong FilterBar.
  public onSelectionChange(event: FilterBar$FilterChangeEvent) {
    this.filterBar.fireEvent("filterChange", event);
  }
  // #endregion

  // #region Lấy toàn bộ giá trị filter hiện tại từ FilterBar và trả về dưới dạng object (Dict).
  public getFilters() {
    const filters = this.filterBar.getFilterGroupItems().reduce<Dict>((acc, item) => {
      const control = item.getControl();
      const name = item.getName();

      switch (true) {
        case this.isControl<Input>(control, "sap.m.Input"):
        case this.isControl<TextArea>(control, "sap.m.TextArea"): {
          const value = control.getValue();

          if (value) {
            acc[name] = value;
          }

          break;
        }
        case this.isControl<DatePicker>(control, "sap.m.DatePicker"):
        case this.isControl<TimePicker>(control, "sap.m.TimePicker"): {
          const value = control.getValue();

          if (value) {
            acc[name] = value;
          }

          break;
        }
        case this.isControl<Select>(control, "sap.m.Select"):
        case this.isControl<ComboBox>(control, "sap.m.ComboBox"): {
          const value = control.getSelectedKey();

          if (value) {
            acc[name] = value;
          }

          break;
        }
        default:
          break;
      }

      return acc;
    }, {});

    console.log("Filters:", filters);

    return filters;
  }
  // #endregion

  // #region Hàm search
  public onSearch() {
    const oDataModel = this.getModel<ODataModel>();
    const tableModel = this.getModel<JSONModel>("table");

    const filters = this.getFilters();

    this.table.setBusy(true);
    oDataModel.read("/LeaveRequestSet", {
      filters: [],
      urlParameters: {},
      success: (response: ODataResponses<DanhSachToTrinhItem[]>) => {
        this.table.setBusy(false);

        console.log("OData read success:", response.results);

        tableModel.setProperty("/rows", response.results);
      },
      error: (error: ODataError) => {
        this.table.setBusy(false);
        console.error("OData read error:", error);
      },
    });
  }
  // #endregion

  // #region Kích hoạt hành động "Refresh" cho FilterBar.
  private onRefresh() {
    this.filterBar.fireSearch();
  }
  // #endregion

  // #region Xử lý sự kiện khi người dùng thay đổi lựa chọn dòng (row selection) trong bảng.
  public onRowSelectionChange() {
    const selectedIndices = this.table.getSelectedIndices();

    const tableModel = this.getModel<JSONModel>("table");

    tableModel.setProperty("/selectedIndices", [...selectedIndices]);
    // tableModel.setProperty("/selectedIndices", selectedIndices);
  }
  // #endregion

  // #endregion
}

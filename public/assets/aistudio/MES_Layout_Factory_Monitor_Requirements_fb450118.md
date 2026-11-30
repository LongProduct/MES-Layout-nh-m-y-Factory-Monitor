# MES – Layout & Factory Monitor

Tổng hợp 14 UC/US: UC-01 đến UC-09, US-10, US-11, UC-12, US-MS-01, US-MS-03. Chỉ giữ chức năng, dữ liệu, tương tác và quy tắc nghiệp vụ; bỏ lịch sử tài liệu và nội dung trùng lặp.

## 1. Phân cấp
- Site → Production Unit → Production Line → Workcenter → Seat; hoặc Site → Production Unit → Workcenter → Seat.
- Seat là vị trí vật lý tĩnh; trạng thái màu phản ánh Bag runtime.
- HUMAN_ONLY: bàn làm việc; HUMAN_MACHINE: vị trí máy.

## 2. Cấu hình sản xuất
### UC-01 – Tạo phân xưởng
- Trường bắt buộc: Site, mã, tên, loại, trạng thái, người quản lý (multi-select). Tổ/Phòng ban bắt buộc nếu có WC trực thuộc. Mô tả, màu tùy chọn. Sequence xuất hiện ở luồng tạo nhưng chưa có đặc tả trường.
- Site cha ACTIVE/DRAFT. Mã tự sinh PUnit_[TYPE]_[SEQ], sửa khi tạo, khóa khi cập nhật, unique trong Site không phân biệt hoa thường.
- Loại: PRODUCTION (mặc định), QC, STORAGE, SUPPORT. Trạng thái DRAFT/ACTIVE/INACTIVE. Màu tự sinh nếu bỏ trống.
- Người quản lý chọn nhiều từ toàn bộ nhân sự, cho phép quản lý trùng giữa các Unit.
- Duplicate: sao chép cấu hình, kích thước, màu, offset vị trí, reset mapping Line/WC. Lưu cập nhật Tree/Canvas; chỉ ACTIVE xuất hiện Monitor/Dispatch và lựa chọn Workgroup.
- Audit CREATE/UPDATE/DELETE; cảnh báo khi ngừng hoạt động còn Workgroup ACTIVE (tài liệu nêu ví dụ, chưa chốt hành vi chặn).

### UC-02, UC-03 – Tạo/cập nhật dây chuyền
- Trường: Unit cha, mã, tên, loại, Org Unit (multi-select), Workcenter (tùy chọn), người quản lý (bắt buộc khi tạo, multi-select), mô tả, trạng thái, màu.
- Unit cha ACTIVE/DRAFT; Org Unit đồng bộ ERP. Mã WG_[TYPE]_[SEQ], khóa khi cập nhật. Loại LINE (mặc định), TEAM, DEPARTMENT, MIXED chỉ để phân loại.
- Line có nhiều WC; WC có thể thuộc nhiều Line, phải cấu hình Unit trước ở Master Data. Nếu có WC phải có ít nhất 1 Org Unit; tổng hợp Worker từ Org Unit để dispatch.
- Cho phép thêm/bớt Org Unit và WC, cập nhật worker list và Canvas. DRAFT/INACTIVE ẩn khỏi Dispatch; INACTIVE màu xám trên Canvas, không điều phối người vào WC.
- Validate mã, Unit, resource, duplicate mapping nếu rule bật. Resource không tồn tại: skip theo UC-02. Audit UPDATE gồm mapping trước/sau.

### UC-04 – Tạo Seat
- Trường: Workcenter (auto, khóa nếu tạo từ WC), số lượng, mã tự sinh, tên, execution mode kế thừa WC, mô tả tùy chọn, trạng thái mặc định DRAFT.
- Bulk create, mã tăng dần; mã unique trong WC, format gợi ý [WC_CODE]_S[SEQ]. Chỉ tạo ở WC ACTIVE hợp lệ.
- Save Draft/Activate; Seat thuộc đúng 1 WC, không trực thuộc Line. Kéo thả sắp xếp trong Grid; di chuyển cùng WC. Audit create/update/config.

## 3. UC-06 – Layout Builder
- Chọn Unit, tải Canvas và danh sách Line/WC/Seat chưa định vị; Layout Tree.
- Vẽ vùng Line tùy chọn; mọi WC dạng Grid, trực thuộc Unit hoặc Line. Kéo Seat vào WC; visual Workbench/Machine theo execution mode.
- Tọa độ Line x,y,w,h; WC x,y,w,h,parent_type,parent_id; Seat x,y tương đối. Di chuyển parent giữ nguyên vị trí tương đối của con.
- Lưu JSON, validate kích thước, overlap, overflow; chặn lưu và highlight đỏ đối tượng lỗi.

## 4. UC-05 – Điều phối người/máy
- Quyền SEAT_ASSIGN_RESOURCE; Seat và nguồn lực ACTIVE, WC có execution mode hợp lệ.
- HUMAN_ONLY: danh sách Worker theo Org Unit mapping, gán 1:1, không gán máy.
- HUMAN_MACHINE: danh sách máy theo cấu hình WC; chỉ gán máy, mỗi máy duy nhất 1 Seat toàn nhà máy. Worker overlay khi thực thi; capability quản lý tại Master Data máy, click máy mở chi tiết.
- Drag & Drop hoặc popup, Save/auto-save; chặn nguồn lực sai loại, trùng vị trí, không hợp lệ. Ghi log assign/unassign.
- Worker chỉ có một execution thao tác tay ON/SETUP tại một thời điểm.

| Bag | HUMAN_ONLY Worker | HUMAN_MACHINE Worker |
|---|---|---|
| IN | Chỉ chuyển cùng WC, mang Bag theo | Như HUMAN_ONLY |
| ON | Chặn | Không áp dụng |
| SETUP | Không áp dụng | Chặn |
| PLUGIN | Không áp dụng | Cho phép rời, custody máy |
| PAUSE/PENDING | Chặn | Cho phép rời, custody máy |
| OFF | Chặn đến OUT | Cho phép rời, worker hợp lệ khác nhận hàng |
| OUT | Không còn ràng buộc từ Bag | Không còn ràng buộc từ Bag |

- Máy chỉ gỡ/thay thế khi mọi Bag đã OUT. Ownership theo event actor started_by/stopped_by/unloaded_by. Worker overlay biến mất khi kết thúc phiên chạy máy (Bag OUT).

## 5. US-MS-01, UC-06 – Factory Monitor
- Render từ Layout JSON; real-time WebSocket/SSE dưới 3 giây, không F5. Zoom, drill-down, collapse/expand Line/WC thành KPI tổng hợp (hoạt động, lỗi).
- Director/Admin toàn Site; Factory Manager Site phụ trách, Unit đầu tiên; Supervisor zoom-to-fit khu vực quản lý, khu vực khác opacity 40%.
- Seat Card: mã Seat, avatar/tên/trạng thái Worker, icon/mã/trạng thái Machine (HUMAN_MACHINE), mã Bag/số lượng/tên sản phẩm, execution status, elapsed time. Hover tooltip elapsed time, target qty, Bag code.
- Màu theo Bag: IN vàng; SETUP xanh dương; ON xanh lá; OFF cam; OUT xám. PLUGIN/PAUSE/PENDING chưa có màu quy định.
- Filter trạng thái/nguồn lực; dim đối tượng không khớp 20%, pulse đối tượng khớp. Mất kết nối: banner cam, cảnh báo dữ liệu trễ, tạm dừng auto-update, thử kết nối lại.

## 6. US-MS-03 – Search Layout
- Header cố định, single input, dropdown gợi ý debounce 300ms; không phân biệt hoa thường/dấu tiếng Việt.
- Tìm mã/tên Line, WC, máy, worker; mã Seat; MO exact hoặc prefix. Các loại khác contains.
- Chọn kết quả/Enter: scroll + zoom, viền vàng pulse 2 lần, dim phần còn lại 20%.
- Nhiều kết quả: Previous/Next, N/tổng; cập nhật focus. Không kết quả: thông báo, không đổi canvas.
- Ctrl+F focus, mũi tên lên/xuống điều hướng, Esc/xóa input reset highlight/dim. Click ngoài dropdown: đóng dropdown, giữ highlight theo AC.

## 7. Danh sách nguồn lực
- Phạm vi Site/Unit theo lựa chọn và phân quyền; Line gồm Tất cả, Line cụ thể, Ngoài Line. Tổ trưởng xem phục vụ điều phối, quản đốc chỉ xem theo UC-07/08/12. Các danh sách xem không thay đổi dữ liệu.

| UC/US | Danh sách | Trường dữ liệu | Yêu cầu |
|---|---|---|---|
| UC-07 | Công nhân rảnh | Mã NV, họ tên, WC, Seat, thời gian bắt đầu rảnh, Có/Chưa có Seat | Chờ điều phối + AVAILABLE; thời gian rảnh giảm dần; loại khi nhận Bag; search mã/tên; realtime |
| UC-08 | Máy rảnh | Mã máy, tên máy, Seat, WC, thời gian bắt đầu rảnh | Chờ điều phối + AVAILABLE; search mã/tên; realtime |
| US-10 | Máy chưa gán Seat | Chưa đặc tả đủ cột | Seat NULL; search mã/tên máy; Line và WC filter |
| US-11 | Công nhân chưa gán Seat | Chưa đặc tả đủ cột | Seat NULL; search mã/tên NV; Line và WC filter |
| UC-12 | Tất cả công nhân | Mã NV, họ tên, WC, mã Seat, bậc nghề, số Bag đang giữ, vắng mặt | Line/WC filter; search mã/tên; sort mã NV; bậc nghề HRM; Bag runtime; chấm công ngày hiện tại; loại khi chuyển đơn vị; realtime |

- Empty state: không có công nhân/máy rảnh hoặc không có công nhân. Với chưa gán Seat, loại các đối tượng đã gán; Ngoài Line = Line NULL trong phạm vi Unit.

## 8. UC-09 – Seat Detail
- Thông tin chung: mã, tên Seat, khu vực, phân xưởng, Line, WC, trạng thái cấu hình, chế độ thực thi, mô tả.
- Bag mẹ hiện thuộc Seat: mã, nhóm, loại, trạng thái thực thi, thời gian ON/SETUP, PAUSE, PENDING tính theo Seat tại công đoạn. Expand/collapse Bag con, ẩn nút nếu không có con; double-click Bag mở trang chi tiết.
- Worker: tên, mã, trạng thái, đơn vị, chức danh. Machine: tên, mã tài sản, trạng thái thực thi, nhóm máy, chế độ, trạng thái tài sản, số giờ/ngày.
- Lịch sử Master Data: ngày/người tạo, ngày/người sửa gần nhất; không bao gồm lịch sử sản xuất.
- Real-time, vẫn hiển thị Seat nếu chưa gán người/máy; empty Bag. Đóng hoặc chỉnh sửa nếu có quyền. Chỉ xem không thay đổi dữ liệu.

## 9. Yêu cầu chung
- Phân quyền truy cập/thao tác theo vai trò và phạm vi. Trạng thái cấu hình DRAFT/ACTIVE/INACTIVE.
- Validation trường bắt buộc, mã trùng, mapping, tọa độ. Feedback thành công/lỗi/cảnh báo. Audit user, timestamp, before_data, after_data theo từng UC. System fields tạo/sửa tự động.

## 10. Điểm cần BA xác nhận (không phải yêu cầu mới)
- UC-01: Sequence có ở luồng tạo nhưng chưa có đặc tả trường; trạng thái mặc định chưa rõ.
- UC-02: unique code trong Unit hay Site; Org Unit bắt buộc luôn hay chỉ khi có WC. UC-03 cũng chưa thống nhất điều kiện Org Unit; người quản lý chưa được liệt kê trong form Edit.
- UC-05: BR3/history v1.6 không gán Worker vào Seat HUMAN_MACHINE trên Layout, nhưng data fields/BR4 còn mô tả nhiều Worker. Quy trình Swap chưa đầy đủ; EX4 được tham chiếu nhưng thiếu đặc tả. AF1 và BR8 khác nhau về Swap khi ON/PAUSE/PENDING.
- Search: mô tả luồng nói click ngoài xóa highlight, AC04 nói giữ highlight. Tóm tắt ưu tiên AC04.
- Chưa có màu PLUGIN/PAUSE/PENDING; chưa có quy tắc chọn màu khi một Seat chứa nhiều Bag.
- UC-07 có ngoại lệ OFF/quét Bag không liên quan trực tiếp danh sách; đã loại khỏi phạm vi tóm tắt.
- UC-09 tiêu đề và ID nội bộ không khớp; bảng trường cuối là dữ liệu công nhân rảnh, không khớp Main Flow. Tóm tắt dùng Main Flow.
- UC-12 bảng lọc ghi công nhân rảnh dù chức năng là tất cả công nhân; trường Vắng mặt chưa rõ quy tắc suy ra từ check-in.
- Không bổ sung chức năng xóa Seat, tạo Workcenter, xuất Excel hoặc điều phối Bag mới vì chưa có đặc tả trong bộ nguồn này.

Nguồn: nội dung Confluence do người dùng cung cấp trong tin nhắn và 5 file TXT đính kèm; chưa kiểm tra hình ảnh/Figma liên kết.

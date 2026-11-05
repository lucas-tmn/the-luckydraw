/** Nội dung hướng dẫn sử dụng (EN / VN). Mỗi mục: tiêu đề + danh sách ý (cho phép <b>, <kbd>). */
export const GUIDE = {
  en: {
    title: 'User guide',
    sections: [
      {
        h: '1. Quick start',
        items: [
          'Check the <b>Participants</b> list on the left.',
          'Pick a prize tab on the right, then press <b>START DRAW</b> or <kbd>Space</kbd>.',
          'The sphere spins and stops by itself after the spin time (3 seconds by default). You can press <b>STOP</b> / <kbd>Space</kbd> to stop it earlier.',
          'The winner appears full screen with the prize name. Press <b>Continue</b> or <kbd>Space</kbd> to go on.'
        ]
      },
      {
        h: '2. Participants',
        items: [
          'Go to <b>Settings → Participants</b> and paste the names, one person per line. Numbers are assigned automatically. Press <b>Done</b> to apply the list.',
          'You can hide or show the participant list to give the lucky sphere more room.'
        ]
      },
      {
        h: '3. Prizes',
        items: [
          'Each prize is a tab on the right. <b>Double-click</b> a tab to rename it; use <b>+ New prize</b> to add a prize.',
          'Set the total slots, winners per draw and the gift in <b>Settings → Prizes</b> (the order there is the tab order).',
          'At the bottom of each tab, <b>Draw quota</b> shows drawn / total. <b>Reset</b> clears that prize’s winners (they return to the list) and <b>+</b> adds one more draw.',
          'Tick <b>Special prize</b> on one prize (only one at a time): it spins for its own time (10 seconds by default, change it in <b>Settings → Program</b>) and ends with an energy-overload finale: the sphere charges up, overloads with lightning, then bursts.',
          'When the sphere stops, the winners’ dots fly to the centre and the result opens automatically.'
        ]
      },
      {
        h: '4. Results',
        items: [
          'Click <b>Results</b> in the top bar to see all winners by prize.',
          'To cancel someone’s result, click that person to remove it. They get the same chance to win as everyone else.',
          'Use <b>Export CSV</b> to save the results to a file.',
          'By default, nobody can win twice in the whole program: once someone wins any prize, they are excluded from every other prize (including prizes added later).',
          'The <b>Allow repeat winners</b> switch next to the draw button is an exception for the selected prize only: in that prize, previous winners can win again (even several times). Each prize, including ones added on the spot, has its own switch.'
        ]
      },
      {
        h: '5. Program settings',
        items: [
          '<b>Settings → Program</b>: event title and subtitle, the spin time and the special-prize spin time (set 0 to stop only with the Stop button).',
          '<b>Settings → Data → Reset program</b> returns everything to its initial state (you will be asked to confirm).'
        ]
      },
      {
        h: '6. Top bar and shortcuts',
        items: [
          '<b>EN / VN</b> switches the language. The speaker button turns sound on or off. The last button toggles fullscreen.',
          '<kbd>Space</kbd>: start, stop and continue. <kbd>Esc</kbd>: close a window.'
        ]
      }
    ]
  },
  vi: {
    title: 'Hướng dẫn sử dụng',
    sections: [
      {
        h: '1. Bắt đầu nhanh',
        items: [
          'Kiểm tra danh sách <b>Người tham gia</b> bên trái.',
          'Chọn một tab giải thưởng bên phải, rồi bấm <b>BẮT ĐẦU QUAY</b> hoặc phím <kbd>Space</kbd>.',
          'Quả cầu quay và tự dừng sau thời gian quay (mặc định 3 giây). Có thể bấm <b>DỪNG</b> / <kbd>Space</kbd> để dừng sớm.',
          'Người trúng thưởng hiện toàn màn hình kèm tên giải. Bấm <b>Tiếp tục</b> hoặc <kbd>Space</kbd> để đi tiếp.'
        ]
      },
      {
        h: '2. Người tham gia',
        items: [
          'Vào <b>Cài đặt → Người tham gia</b> và dán danh sách tên, mỗi dòng một người. Số thứ tự được đánh tự động. Bấm <b>Xong</b> để áp dụng danh sách.',
          'Có thể ẩn/hiện danh sách người tham gia để tăng diện tích hiển thị vòng quay may mắn.'
        ]
      },
      {
        h: '3. Giải thưởng',
        items: [
          'Mỗi giải là một tab bên phải. <b>Nhấp đúp</b> vào tab để đổi tên; dùng <b>+ Giải mới</b> để thêm giải.',
          'Đặt tổng số suất, số người/lượt quay và quà tặng trong <b>Cài đặt → Giải thưởng</b> (thứ tự ở đó chính là thứ tự tab).',
          'Cuối mỗi tab, <b>Số lượng quay</b> hiển thị đã quay / tổng. <b>Đặt lại</b> xóa người trúng của giải đó (họ quay về danh sách) và nút <b>+</b> thêm một lượt quay.',
          'Tick <b>Giải đặc biệt</b> ở một giải (chỉ một giải tại một thời điểm): giải này quay theo thời gian riêng (mặc định 10 giây, chỉnh tại <b>Cài đặt → Chương trình</b>) và kết thúc bằng màn quá tải năng lượng: quả cầu tích tụ năng lượng, quá tải tia điện rồi bùng nổ.',
          'Khi quả cầu dừng, đốm sáng của người thắng bay ra giữa và kết quả tự động mở ra.'
        ]
      },
      {
        h: '4. Kết quả',
        items: [
          'Bấm <b>Kết quả</b> ở thanh trên để xem toàn bộ người trúng theo từng giải.',
          'Khi muốn hủy kết quả của một người, bấm vào một người để xóa kết quả đó. Người này sẽ được cơ hội trúng giải như những người khác.',
          'Dùng <b>Xuất CSV</b> để lưu kết quả ra file.',
          'Mặc định, không ai được trúng 2 lần trong toàn chương trình: đã trúng một giải bất kỳ thì bị loại khỏi mọi giải khác (kể cả giải thêm sau này).',
          'Công tắc <b>Cho phép trúng lại</b> cạnh nút quay là ngoại lệ chỉ cho giải đang chọn: ở giải đó, người đã trúng vẫn có thể trúng lại (kể cả nhiều lần). Mỗi giải, kể cả giải thêm tạm thời, có công tắc riêng.'
        ]
      },
      {
        h: '5. Cài đặt chương trình',
        items: [
          '<b>Cài đặt → Chương trình</b>: tiêu đề và phụ đề sự kiện, thời gian quay và thời gian quay của giải đặc biệt (đặt 0 để chỉ dừng bằng nút Dừng).',
          '<b>Cài đặt → Dữ liệu → Đặt lại chương trình</b> đưa mọi thứ về trạng thái ban đầu (có hỏi xác nhận).'
        ]
      },
      {
        h: '6. Thanh trên và phím tắt',
        items: [
          '<b>EN / VN</b> đổi ngôn ngữ. Nút loa bật/tắt âm thanh. Nút cuối cùng bật/tắt toàn màn hình.',
          '<kbd>Space</kbd>: bắt đầu, dừng và tiếp tục. <kbd>Esc</kbd>: đóng cửa sổ.'
        ]
      }
    ]
  }
};

/** Đa ngôn ngữ EN / VN (mặc định EN). `t(key, {vars})` đọc ngôn ngữ phản ứng nên giao diện tự cập nhật khi đổi. */
import Vue from 'vue';
import { getPref, setPref } from './storage';

const DICT = {
  en: {
    peopleCount: '{n} people', sampleSize: 'Sample size', fillSample: 'Generate sample list', peoplePh: '85401;Emma Nguyen\n85402;Liam Tran\n85403;Olivia Le', flipHint: 'Click each spark to flip it', trollHint: 'Click the face!', peopleFormat: 'One person per line: employee code;name (e.g. 85401;Emma Nguyen). A line without a code is just a name.',
    peopleApplied: 'Participant list updated: {n} people.', peopleRemovedWinners: '{n} result(s) of removed people were cleared.',
    dataIntro: 'Data is stored in this browser only. Reset the program to return everything to its initial state.',
    resetBtn: 'Reset', resetProgram: 'Reset program', resetProgramD: 'Restores the participant list, prizes, settings and clears all draw results.', cannotUndo: 'This cannot be undone.',
    confirmReset: 'Reset everything', resetDone: 'Program reset.',
    guide: 'User guide',     collapse: 'Hide list', expand: 'Show list', results: 'Results', settings: 'Settings', soundOn: 'Sound on', soundOff: 'Sound off', fullscreen: 'Fullscreen',
    spinning: 'SPINNING', ready: 'READY', left: '{n} left', noPrizeYet: 'no prizes yet',
            hintStart: 'to start', hintStop: 'to stop', hintNext: 'to continue',
    special: 'Special prize', specialTip: 'Only one prize can be special: it uses its own spin time (Settings → Program) and ends with an energy-overload finale.', specialTag: 'SPECIAL',
    allin: 'Allow repeat winners', allinTip: 'This prize only: people who already won (in any prize) can win again. Other prizes keep excluding past winners.',
    ctaStop: 'STOP', ctaPicking: 'PICKING…', ctaNoPrize: 'NO PRIZE', ctaOutPrize: 'ALL PRIZES DRAWN', ctaStart: 'START DRAW',
    participants: 'Participants', noParticipants: 'No participants yet.', noParticipantsHint: 'Go to <b>Settings → Participants</b> to import a list.',
    no: 'No. {n}',
    winners: 'Winners', pressStart: 'Press <b>Start draw</b> to begin!', noWinnersFor: 'No winners yet for {name}.',
    gift: 'Gift', quota: 'Draw quota', perSpin: '{n} per draw', reset: 'Reset', addOne: 'Add one more draw',
    newPrize: 'New prize', prizeN: 'Prize {n}', renameTip: 'Double-click to rename', noPrizes: 'No prizes yet.',
    resetTitle: 'Reset this prize?', resetMsg: 'Remove all {n} winner(s) of “{name}”? They return to the draw pool.', resetOk: 'Reset', resetDone: 'Prize reset',
    extraDone: 'Added one more draw to “{name}”',
    congrats: 'CONGRATULATIONS', luckyOne: 'Lucky winner', luckyMany: 'Lucky winners', cont: 'Continue',
    // results modal
    resultsTitle: 'Draw results', noResults: 'No results yet. Start drawing!', notDrawn: 'Not drawn yet', clickRemove: 'Click to remove this result',
    resultsTip: 'Click a person to remove; they return to the draw pool.', exportCsv: 'Export CSV', close: 'Close', unnamedPrize: 'Unnamed prize',
    removeTitle: 'Remove result?', removeMsg: 'Remove “{who}” from {prize}? They return to the draw pool.', remove: 'Remove', removed: 'Result removed',
    csvHead: 'Prize,Gift,No.,Code,Name,Time',
    // settings
    tabPrizes: 'Prizes', tabPeople: 'Participants', tabGeneral: 'Program', tabData: 'Data', autoSaved: 'Auto-saved', done: 'Done',
    // general
    volumes: 'Sound levels', volMusic: 'Background music', volFx: 'Spin sound effects', volWin: 'Winning sound', volumesHint: 'Changes apply at once and are remembered in this browser. The speaker button in the top bar mutes everything.',
    eventTitle: 'Event title', eventSub: 'Subtitle', 
    
    
    spinTime: 'Spin time', seconds: '{n} s', manual: 'Manual', spinHint: 'The sphere stops automatically after this time. Set 0 to stop only with the Stop button.',
    specialTime: 'Special prize spin time', specialTimeHint: 'Used for the prize marked as special (see Settings → Prizes). Default 10 seconds.',
    language: 'Language',
    // prizes tab
    prizesIntro: 'Each prize has a name, total slots (winners in all), winners per draw and a gift. The order below is the tab order on the main screen. Changes save automatically.',
    prizeName: 'Prize name', prizeQty: 'Total slots', prizePer: 'Winners per draw', prizeGift: 'Gift', prizeNamePh: 'e.g. First Prize', prizeGiftPh: 'e.g. 1 × LG OLED 55" TV',
    moveUp: 'Move up', moveDown: 'Move down', delPrize: 'Delete prize', addPrize: 'Add prize',
    delPrizeTitle: 'Delete prize?', delPrizeMsg: 'Delete “{name}”{extra}?', delPrizeExtra: ' and its {n} drawn result(s)', unnamedLower: 'unnamed prize', del: 'Delete',
    // people tab
    peopleTitle: 'Participant list', 
    
    
    
    
    // data tab
    
    
    
    
    
    
    // misc
    confirm: 'Confirm', ok: 'OK', cancel: 'Cancel', closeEsc: 'Close (Esc)',
    noOne: 'No one left to draw. Turn on “Allow previous winners to draw again” or add more people.',
    noPrizeToast: 'No prizes. Add one in Settings.', prizeOut: 'This prize has no draws left. Use “+” under the quota to add one.',
    storageFull: 'Could not save data (browser storage is full).',
    sample1: 'First Prize', sample2: 'Second Prize', sample3: 'Third Prize'
  },
  vi: {
    peopleCount: '{n} người', sampleSize: 'Số lượng mẫu', fillSample: 'Tạo danh sách mẫu', peoplePh: '85401;Nguyễn Văn An\n85402;Trần Thị Bình\n85403;Lê Hoàng Cường', flipHint: 'Bấm từng đốm sáng để lật', trollHint: 'Bấm vào mặt này!', peopleFormat: 'Mỗi dòng một người: mã nhân viên;họ tên (ví dụ 85401;Nguyễn Văn An). Dòng không có mã sẽ chỉ là tên.',
    peopleApplied: 'Đã cập nhật danh sách: {n} người.', peopleRemovedWinners: 'Đã xóa {n} kết quả của những người không còn trong danh sách.',
    dataIntro: 'Dữ liệu được lưu trong trình duyệt của máy này. Đặt lại chương trình để đưa mọi thứ về trạng thái ban đầu.',
    resetBtn: 'Đặt lại', resetProgram: 'Đặt lại chương trình', resetProgramD: 'Khôi phục danh sách người tham gia, giải thưởng, cài đặt và xóa toàn bộ kết quả quay.', cannotUndo: 'Không thể hoàn tác.',
    confirmReset: 'Đặt lại toàn bộ', resetDone: 'Đã đặt lại chương trình.',
    guide: 'Hướng dẫn sử dụng',     collapse: 'Ẩn danh sách', expand: 'Hiện danh sách', results: 'Kết quả', settings: 'Cài đặt', soundOn: 'Bật âm thanh', soundOff: 'Tắt âm thanh', fullscreen: 'Toàn màn hình',
    spinning: 'ĐANG QUAY', ready: 'SẴN SÀNG', left: 'còn {n} suất', noPrizeYet: 'chưa có giải thưởng',
            hintStart: 'để bắt đầu', hintStop: 'để dừng', hintNext: 'để tiếp tục',
    special: 'Giải đặc biệt', specialTip: 'Chỉ một giải được đặt là đặc biệt: dùng thời gian quay riêng (Cài đặt → Chương trình) và kết thúc bằng màn quá tải năng lượng.', specialTag: 'ĐẶC BIỆT',
    allin: 'Cho phép trúng lại', allinTip: 'Chỉ áp dụng cho giải này: người đã trúng (ở bất kỳ giải nào) vẫn có thể trúng lại. Các giải khác vẫn loại người đã trúng.',
    ctaStop: 'DỪNG', ctaPicking: 'ĐANG CHỌN…', ctaNoPrize: 'CHƯA CÓ GIẢI', ctaOutPrize: 'ĐÃ HẾT SUẤT', ctaStart: 'BẮT ĐẦU QUAY',
    participants: 'Người tham gia', noParticipants: 'Chưa có người tham gia.', noParticipantsHint: 'Vào <b>Cài đặt → Người tham gia</b> để nhập danh sách.',
    no: 'Số {n}',
    winners: 'Vinh danh', pressStart: 'Bấm <b>Bắt đầu quay</b> để khởi động!', noWinnersFor: 'Chưa có người trúng {name}.',
    gift: 'Phần quà', quota: 'Số lượng quay', perSpin: 'mỗi lượt {n} người', reset: 'Đặt lại', addOne: 'Thêm một lượt quay',
    newPrize: 'Giải mới', prizeN: 'Giải {n}', renameTip: 'Bấm đúp để đổi tên', noPrizes: 'Chưa có giải thưởng.',
    resetTitle: 'Đặt lại giải này?', resetMsg: 'Xóa {n} người đã trúng “{name}”? Họ sẽ quay lại danh sách bốc thăm.', resetOk: 'Đặt lại', resetDone: 'Đã đặt lại giải',
    extraDone: 'Đã thêm một lượt quay cho “{name}”',
    congrats: 'CHÚC MỪNG', luckyOne: 'Người may mắn', luckyMany: 'Những người may mắn', cont: 'Tiếp tục',
    resultsTitle: 'Kết quả quay thưởng', noResults: 'Chưa có kết quả nào. Hãy bắt đầu quay!', notDrawn: 'Chưa quay', clickRemove: 'Bấm để xóa kết quả này',
    resultsTip: 'Bấm vào một người để xóa; người đó sẽ quay lại danh sách bốc thăm.', exportCsv: 'Xuất CSV', close: 'Đóng', unnamedPrize: 'Giải chưa đặt tên',
    removeTitle: 'Xóa kết quả?', removeMsg: 'Xóa “{who}” khỏi {prize}? Người này sẽ quay lại danh sách bốc thăm.', remove: 'Xóa', removed: 'Đã xóa kết quả',
    csvHead: 'Giải thưởng,Phần quà,Số thứ tự,Mã nhân viên,Họ tên,Thời gian',
    tabPrizes: 'Giải thưởng', tabPeople: 'Người tham gia', tabGeneral: 'Chương trình', tabData: 'Dữ liệu', autoSaved: 'Tự động lưu', done: 'Xong',
    volumes: 'Âm lượng', volMusic: 'Nhạc nền', volFx: 'Hiệu ứng khi quay', volWin: 'Âm thanh chúc mừng', volumesHint: 'Áp dụng ngay và được nhớ trên trình duyệt này. Nút loa trên thanh trên cùng sẽ tắt toàn bộ âm thanh.',
    eventTitle: 'Tiêu đề chương trình', eventSub: 'Dòng phụ', 
    
    
    spinTime: 'Thời gian quay', seconds: '{n} giây', manual: 'Thủ công', spinHint: 'Quả cầu tự dừng sau khoảng thời gian này. Chọn 0 để chỉ dừng khi bấm nút “Dừng”.',
    specialTime: 'Thời gian quay giải đặc biệt', specialTimeHint: 'Áp dụng cho giải được đánh dấu đặc biệt (Cài đặt → Giải thưởng). Mặc định 10 giây.',
    language: 'Ngôn ngữ',
    prizesIntro: 'Mỗi giải gồm tên giải thưởng, tổng số suất (tổng số người trúng của giải), số người chọn mỗi lượt quay và phần quà. Thứ tự bên dưới là thứ tự các tab ở màn hình chính. Mọi thay đổi được lưu tự động.',
    prizeName: 'Tên giải thưởng', prizeQty: 'Tổng số suất', prizePer: 'Số người/lượt quay', prizeGift: 'Phần quà', prizeNamePh: 'VD: Giải Nhất', prizeGiftPh: 'VD: 01 chiếc Tivi LG OLED 55 inch',
    moveUp: 'Đưa lên', moveDown: 'Đưa xuống', delPrize: 'Xóa giải thưởng', addPrize: 'Thêm giải thưởng',
    delPrizeTitle: 'Xóa giải thưởng?', delPrizeMsg: 'Xóa “{name}”{extra}?', delPrizeExtra: ' và {n} kết quả đã quay của giải này', unnamedLower: 'giải chưa đặt tên', del: 'Xóa',
    peopleTitle: 'Danh sách người tham gia', 
    
    
    
    
    
    
    
    
    
    
    confirm: 'Xác nhận', ok: 'Đồng ý', cancel: 'Hủy', closeEsc: 'Đóng (Esc)',
    noOne: 'Không còn ai để quay. Hãy bật “Cho phép người đã trúng quay lại” hoặc bổ sung danh sách.',
    noPrizeToast: 'Chưa có giải thưởng. Hãy thêm giải trong Cài đặt.', prizeOut: 'Giải này đã hết lượt quay. Bấm “+” ở mục số lượng để thêm.',
    storageFull: 'Không lưu được dữ liệu (bộ nhớ trình duyệt đầy).',
    sample1: 'Giải Nhất', sample2: 'Giải Nhì', sample3: 'Giải Ba'
  }
};

export const i18n = Vue.observable({ lang: getPref('lang', 'en') === 'vi' ? 'vi' : 'en' });
if (typeof document !== 'undefined') document.documentElement.lang = i18n.lang;

export function setLang(l) {
  i18n.lang = l === 'vi' ? 'vi' : 'en';
  setPref('lang', i18n.lang);
  document.documentElement.lang = i18n.lang;
}

export function t(key, vars) {
  const s = (DICT[i18n.lang] && DICT[i18n.lang][key]) || DICT.en[key] || key;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined ? m : vars[k])) : s;
}

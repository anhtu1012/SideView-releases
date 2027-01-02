/**
 * Every word on the site, in both languages. `**bold**`, `code` and [links](https://…) work in the longer texts.
 * Facts come from the README and changelog of SideView. The newest version is never written here: it comes from GitHub.
 */
import { FILES, latestFile, SITE_URL } from '../site.config.ts';

const fileLink = (name: string) => `[${name}](${latestFile(name)})`;
const webUrl = `${SITE_URL}app/`;

type Feature = [name: string, detail: string];

const vi = {
  meta: {
    title: 'SideView: biến điện thoại, máy tính bảng thành màn hình phụ cho Windows',
    description:
      'Dùng iPhone, iPad, điện thoại hay máy tính bảng Android làm màn hình phụ, màn hình cảm ứng và trackpad cho máy tính Windows — qua ứng dụng Android hoặc ngay trên trình duyệt bằng mã QR.',
  },
  nav: { download: 'Tải về', features: 'Tính năng', install: 'Cài đặt', web: 'Bản Web', news: 'Có gì mới', main: 'Các phần của trang' },
  otherLanguage: { label: 'English', title: 'Read this page in English' },
  hero: {
    title: 'Màn\u00a0hình thứ\u00a0ba nằm\u00a0ngay trong\u00a0túi\u00a0bạn',
    lead: 'SideView biến điện thoại, máy tính bảng (iPhone, iPad, Android) hoặc cả một chiếc laptop khác thành màn hình phụ cho máy tính Windows. Mở rộng để có thêm chỗ, hoặc nhân đôi đúng màn hình bạn chọn, qua Wi-Fi, cáp USB hoặc ngay trên trình duyệt.',
    both: 'Cài trên Windows; dùng ứng dụng trên Android để có đầy đủ tính năng, hoặc kết nối ngay qua trình duyệt trên laptop khác, iPhone, iPad và Android bằng mã QR hoặc nhập mã 6 số thủ công. Không cần tạo tài khoản.',
  },
  download: {
    windows: { label: 'Tải cho Windows', needs: 'Windows 10/11, 64-bit' },
    android: { label: 'Tải cho Android', needs: 'Android 7.1 trở lên' },
    web: { label: 'Mở bản Web (iPhone, iPad, Laptop)', needs: 'Safari, Chrome, Edge · QR hoặc mã 6 số' },
    yours: 'Hợp với máy này',
  },
  version: {
    checking: 'Đang kiểm tra bản mới nhất…',
    latest: (version: string, date: string) => `Bản mới nhất: ${version}, phát\u00a0hành\u00a0${date}`,
    saved: (version: string, checked: string) =>
      `Chưa hỏi được có bản mới hơn không. Lúc ${checked}, bản mới nhất là ${version}. Nút tải luôn lấy bản mới nhất.`,
  },
  demo: {
    label: 'Hình minh họa ba màn hình: laptop và màn hình rời mở rộng với nhau, điện thoại nhân đôi một trong hai hoặc làm màn hình thứ ba.',
    apps: { slides: 'Trình chiếu', sheet: 'Bảng tính', chat: 'Trò chuyện' },
    laptop: 'Laptop',
    first: 'màn hình chính',
    monitor: 'Màn hình rời',
    second: 'mở rộng',
    phone: 'Điện thoại',
    phoneShows: { monitor: 'nhân đôi màn hình rời', laptop: 'nhân đôi laptop', extend: 'mở rộng, màn hình thứ ba' },
    choose: 'Bạn muốn điện thoại hiện gì?',
    modes: { monitor: 'Nhân đôi màn hình rời', laptop: 'Nhân đôi laptop', extend: 'Mở rộng thành màn hình thứ ba' },
    explain: {
      monitor: 'Laptop và màn hình rời mở rộng với nhau, điện thoại hiện lại đúng màn hình rời. Thử kéo một cửa sổ qua lại xem.',
      laptop: 'Đổi màn hình ngay trong menu trên điện thoại. SideView nhớ lựa chọn cho lần kết nối sau.',
      extend: 'Để khung trò chuyện trên điện thoại, hai màn hình lớn dành trọn cho việc chính. Thử kéo cửa sổ khác sang điện thoại.',
    },
  },
  highlights: {
    title: 'Những tính năng đáng thử nhất',
    items: [
      ['Cả nhóm cùng xem một màn hình', 'Nhiều điện thoại, máy tính bảng xem cùng lúc. Bạn chọn máy nào được điều khiển, máy nào chỉ xem. Một máy chậm hay rớt mạng, các máy khác vẫn chạy bình thường.'],
      ['Điện thoại làm chuột không dây', 'Di ngón để đưa con trỏ, bấm nút Trái, Phải ngay trên màn hình và cảm nhận máy rung. Hoặc chạm thẳng lên hình như màn hình cảm ứng.'],
      ['Ra ngoài vẫn mở được máy ở nhà', 'Điện thoại dùng 4G vẫn thấy màn hình máy tính ở nhà. Cài thêm Tailscale trên cả hai máy là nối được qua Internet.'],
      ['Chữ nhỏ thì phóng to', 'Hai ngón để phóng và di chuyển hình, một ngón vẫn điều khiển máy tính. Ở chế độ mở rộng, nút Aa đổi luôn cỡ chữ của Windows.'],
    ] as Feature[],
    slides: 'Trình chiếu',
    sheet: 'Bảng tính',
    controls: 'Được điều khiển',
    watches: 'Chỉ xem',
    left: 'Trái',
    right: 'Phải',
    home: 'Wi-Fi ở nhà',
    outside: '4G bên ngoài',
  },
  more: {
    title: 'Dùng lâu mới thấy thích',
    items: [
      ['Không cần cài app trên iPhone, iPad & Laptop phụ', 'Quét mã QR hoặc kết nối thủ công bằng địa chỉ LAN + mã PIN 6 số (hoặc sao chép liên kết) ngay trong Safari, Chrome, Edge — hỗ trợ độ phân giải laptop tới 2560×1600, toàn màn hình, âm thanh nền, chế độ chuột, bút và clipboard hai chiều.'],
      ['Chiếu điện thoại lên máy tính', 'Xem màn hình điện thoại trong một cửa sổ riêng trên Windows, nghe âm thanh và điều khiển bằng chuột, bàn phím của máy tính.'],
      ['Nét và mượt', 'Hình đúng độ phân giải của thiết bị, tối đa 120 Hz, độ trễ thấp.'],
      ['Tự nối lại', 'Mất sóng, SideView tự nối lại trong 3 phút. Mạng chậm, SideView tự giảm chất lượng để hình không bị trễ dồn.'],
      ['Bút và bàn phím', 'Vẽ bằng bút có lực nhấn, gõ bằng bàn phím rời hoặc bàn phím trên màn hình.'],
      ['Nghe và sao chép', 'Âm thanh của máy tính phát trên thiết bị. Văn bản đã sao chép dùng được ở cả hai bên.'],
      ['Ghép đôi riêng tư', 'Kết nối Wi-Fi phải ghép đôi bằng mã 6 số và được mã hóa AES-256-GCM.'],
      ['Tự cập nhật', 'Có bản mới, SideView tự cài khi bạn không dùng. Android 11 trở xuống hỏi bạn trước khi cài.'],
    ] as Feature[],
  },
  tryIt: {
    title: 'Lấy điện thoại ra thử ngay',
    text: 'Cài trên máy tính, rồi kết nối qua ứng dụng Android hoặc quét mã QR trên trình duyệt iPhone, iPad để kéo cửa sổ đầu tiên sang.',
  },
  install: {
    title: 'Cài đặt',
    windows: {
      title: 'Trên máy tính',
      steps: [
        `Tải và mở ${fileLink(FILES.windows)}.`,
        'Giữ dấu tích ở **Install the virtual display driver** để có màn hình phụ thật. Nếu bỏ qua, điện thoại chỉ hiện lại màn hình chính.',
        'Muốn dùng cáp USB, giữ cả dấu tích ở **Enable USB cable connections** nếu bộ cài có hỏi.',
        'Chọn **Yes** khi Windows hỏi quyền quản trị hoặc hỏi có tin cậy driver không.',
      ],
      warning: {
        title: 'Windows sẽ hiện cảnh báo',
        text: 'Bộ cài chưa được ký số nên SmartScreen có thể báo “Windows protected your PC”. Nếu bạn tải file từ trang này, bấm **More info**, rồi **Run anyway**.',
      },
    },
    android: {
      title: 'Trên Android (file APK)',
      steps: [
        `Tải ${fileLink(FILES.android)}, rồi mở file vừa tải.`,
        'Khi Android hỏi, cho phép cài ứng dụng từ nguồn này, rồi quay lại và chọn **Cài đặt**.',
      ],
      warning: {
        title: 'Android sẽ hỏi lại',
        text: 'SideView không nằm trên Google Play nên Play Protect có thể đề nghị quét hoặc cảnh báo. Chỉ cài tiếp nếu bạn tải file từ trang này.',
      },
      qr: 'Quét mã này để mở trang trên điện thoại.',
      onPhone: 'Trên máy tính, mở địa chỉ này để tải bản Windows:',
    },
    web: {
      title: 'Trên iPhone, iPad & bản Web (Safari)',
      lead: 'Trên iPhone và iPad, SideView không cần tải trên App Store — bạn mở trực tiếp bản Web bằng **Safari** rồi thêm ra Màn hình chính để dùng toàn màn hình như ứng dụng thật.',
      openButton: 'Mở bản Web SideView',
      addressLabel: 'Địa chỉ bản Web:',
      pickLabel: 'Chọn thiết bị Apple',
      iphoneTab: 'iPhone (Safari)',
      ipadTab: 'iPad (Safari)',
      iphoneCaption: 'Safari iPhone',
      iphoneWhere: 'Thanh dưới màn hình',
      iphonePointer: '▲ Bấm biểu tượng Chia sẻ ở chính giữa thanh dưới',
      iphoneCompactNote:
        'Lưu ý: Nếu thanh Safari thu gọn chỉ hiện dấu **•••** ở góc dưới bên phải, hãy bấm **•••** trước rồi chọn **Chia sẻ**. Khi xoay ngang màn hình, nút Chia sẻ nằm ở thanh phía trên.',
      ipadCaption: 'Safari iPad',
      ipadWhere: 'Góc trên bên phải',
      ipadPointer: '▲ Bấm nút Chia sẻ ở góc trên bên phải thanh địa chỉ',
      steps: [
        `Mở [bản Web SideView](${webUrl}) bằng **Safari** (hoặc quét mã QR trong mục **Không cần cài app → Hiện mã QR** trên SideView Windows). Nếu lỡ mở bằng Zalo, Messenger, Facebook hay Chrome, hãy chọn **Mở trong Safari** trước.`,
        'Chạm nút **Chia sẻ** (ô vuông có mũi tên hướng lên) theo đúng vị trí minh họa bên cạnh.',
        '**Cuộn xuống dưới** trong bảng Chia sẻ và chọn **Thêm vào MH chính** (Add to Home Screen — biểu tượng ô vuông có dấu `+`). Nếu chưa thấy, bấm **Xem thêm** (More).',
        'Bấm **Thêm** (Add) ở góc trên bên phải, sau đó mở biểu tượng **SideView** ngoài Màn hình chính để hình phủ kín toàn màn hình và không cần quét lại mã QR.',
      ],
      androidWeb:
        'Dùng bản Web trên Android (không cài APK): mở trên **Chrome**, chạm dấu **⋮** ở góc trên bên phải → chọn **Cài đặt ứng dụng** hoặc **Thêm vào màn hình chính**.',
    },
    connect: {
      title: 'Kết nối lần đầu',
      steps: [
        'Cho hai máy vào cùng một mạng Wi-Fi, rồi mở SideView trên cả hai. Nếu tường lửa Windows hỏi, cho phép SideView trên mạng riêng.',
        'Trên máy tính, chọn điện thoại trong mục **Thiết bị của bạn**.',
        'So mã 6 số trên hai màn hình. **Chỉ chấp nhận khi hai mã giống nhau.** Bước này chỉ làm một lần.',
        'Kéo cửa sổ sang màn hình mới.',
      ],
      usb: 'Dùng cáp USB: bật **Gỡ lỗi USB** trong Tùy chọn nhà phát triển trên điện thoại, cắm cáp, rồi cho phép máy tính này.',
      browser: 'Dùng trên laptop khác, iPhone, iPad hoặc không cần cài app: trong SideView trên Windows, bấm **Hiện mã QR / Kết nối thủ công** ở mục **Không cần cài app**, rồi quét mã QR bằng camera, nhập địa chỉ LAN + mã 6 số trên trình duyệt máy kia, hoặc sao chép liên kết kết nối.',
    },
    old: {
      title: 'Đang dùng SideView cũ hơn 0.2.24 trên điện thoại?',
      text: 'Gỡ SideView trên điện thoại một lần, cài lại bản mới, rồi ghép đôi lại. Từ bản 0.2.24, SideView trên cả máy tính và điện thoại tự cập nhật, nên bạn không phải làm lại việc này.',
    },
  },
  news: {
    title: 'Có gì mới',
    titleFor: (version: string) => `Có gì mới trong ${version}`,
    titleSaved: (version: string) => `Có gì trong ${version}`,
    released: 'Phát hành',
    sizes: { windows: 'Bản Windows', android: 'Bản Android' },
    language: '',
    saved: (checked: string) => `Trang này chưa hỏi được GitHub. Đây là bản gần nhất đã thấy, lúc ${checked}; có thể đã có bản mới hơn.`,
    missing: 'Hiện chưa đọc được ghi chú của bản mới nhất. Bạn có thể xem trên GitHub.',
    all: 'Xem tất cả các bản',
  },
  footer: {
    note: 'Trang này không theo dõi người xem.',
    webApp: 'Mở bản Web',
    checksums: 'Mã kiểm tra file (SHA-256)',
    releases: 'Các bản phát hành',
    fonts: 'Giấy phép phông chữ',
  },
};

export type Content = typeof vi;

const en: Content = {
  meta: {
    title: 'SideView: turn your phone or tablet into a second screen for Windows',
    description:
      'Use an iPhone, iPad, or Android phone or tablet as a second screen, touch screen and trackpad for your Windows PC — with the Android app or straight from the browser via QR code.',
  },
  nav: { download: 'Download', features: 'Features', install: 'Install', web: 'Web app', news: 'What’s new', main: 'Parts of this page' },
  otherLanguage: { label: 'Tiếng Việt', title: 'Xem trang này bằng tiếng Việt' },
  hero: {
    title: 'Your third\u00a0screen is already in\u00a0your\u00a0pocket',
    lead: 'SideView turns iPhones, iPads, Android phones and tablets, or even a second laptop into an extra screen for your Windows PC. Extend for more room, or duplicate exactly the monitor you choose, over Wi-Fi, a USB cable, or right in the browser.',
    both: 'Install on Windows; add the Android app for the full set of features, or connect in the browser on another laptop, iPhone, iPad or Android via QR code or manual 6-digit PIN. No account needed.',
  },
  download: {
    windows: { label: 'Download for Windows', needs: 'Windows 10/11, 64-bit' },
    android: { label: 'Download for Android', needs: 'Android 7.1 or newer' },
    web: { label: 'Open Web App (iPhone, iPad, Laptop)', needs: 'Safari, Chrome, Edge · QR or 6-digit PIN' },
    yours: 'Fits this device',
  },
  version: {
    checking: 'Checking the newest version…',
    latest: (version, date) => `Newest version: ${version}, released\u00a0${date.replaceAll(' ', '\u00a0')}`,
    saved: (version, checked) =>
      `Could not check for a newer version. At ${checked}, the newest was ${version}. The buttons always download the newest one.`,
  },
  demo: {
    label: 'Illustration of three screens: a laptop and a monitor extend each other, and a phone duplicates one of them or becomes the third screen.',
    apps: { slides: 'Slides', sheet: 'Spreadsheet', chat: 'Chat' },
    laptop: 'Laptop',
    first: 'main screen',
    monitor: 'Monitor',
    second: 'extended',
    phone: 'Phone',
    phoneShows: { monitor: 'duplicates the monitor', laptop: 'duplicates the laptop', extend: 'extended, third screen' },
    choose: 'What should the phone show?',
    modes: { monitor: 'Duplicate the monitor', laptop: 'Duplicate the laptop', extend: 'Extend as a third screen' },
    explain: {
      monitor: 'The laptop and the monitor extend each other, and the phone shows exactly what is on the monitor. Try dragging a window across.',
      laptop: 'Switch screens from the menu on the phone. SideView remembers your choice for the next connection.',
      extend: 'Keep the chat on the phone and both big screens free for your work. Try dragging another window to the phone.',
    },
  },
  highlights: {
    title: 'The features to try first',
    items: [
      ['One screen for the whole group', 'Several phones and tablets can watch at once. You choose which may control the PC and which only watch. If one is slow or drops out, the others carry on.'],
      ['Your phone as a wireless mouse', 'Slide a finger to move the cursor, press Left and Right on the screen and feel it vibrate. Or touch the picture directly, like a touch screen.'],
      ['Reach your home PC from outside', 'A phone on mobile data can still show the screen of your PC at home. Add Tailscale to both and they connect over the Internet.'],
      ['Small text? Zoom in', 'Two fingers zoom and move the picture while one finger still controls the PC. When extended, the Aa button changes the Windows text size too.'],
    ],
    slides: 'Slides',
    sheet: 'Spreadsheet',
    controls: 'Can control',
    watches: 'Only watches',
    left: 'Left',
    right: 'Right',
    home: 'Wi-Fi at home',
    outside: 'Mobile data',
  },
  more: {
    title: 'The things you notice later',
    items: [
      ['No app needed on iPhone, iPad & a second laptop', 'Scan the QR code or connect manually with a LAN address + 6-digit PIN (or copied link) in Safari, Chrome, or Edge — with auto laptop resolution up to 2560×1600, fullscreen, background audio, trackpad mode, pen and two-way clipboard.'],
      ['Show your phone on the PC', 'View your phone’s screen in a window on Windows, hear its audio, and control it with your PC’s mouse and keyboard.'],
      ['Sharp and smooth', 'The picture matches the device’s resolution, at up to 120 Hz, with low latency.'],
      ['Reconnects by itself', 'If the signal drops, SideView keeps trying for 3 minutes. On a slow network it lowers the picture quality so the picture does not fall behind.'],
      ['Pen and keyboard', 'Draw with a pressure-sensitive pen, type on a hardware or on-screen keyboard.'],
      ['Sound and clipboard', 'The PC’s sound plays on the device. Copied text works on both sides.'],
      ['Private pairing', 'Wi-Fi connections are paired with a 6-digit code and encrypted with AES-256-GCM.'],
      ['Updates itself', 'SideView installs new versions while you are not using it. Android 11 and older ask you first.'],
    ],
  },
  tryIt: {
    title: 'Take out your phone and try it',
    text: 'Install it on the PC, then connect with the Android app or scan the QR code in the browser on iPhone or iPad to drag your first window across.',
  },
  install: {
    title: 'Install',
    windows: {
      title: 'On the PC',
      steps: [
        `Download and open ${fileLink(FILES.windows)}.`,
        'Keep **Install the virtual display driver** ticked to get a real second screen. Without it, the phone only mirrors the main screen.',
        'To use a USB cable, also keep **Enable USB cable connections** ticked if the setup offers it.',
        'Choose **Yes** when Windows asks for administrator rights or whether to trust the driver.',
      ],
      warning: {
        title: 'Windows will show a warning',
        text: 'The setup is not code-signed, so SmartScreen may say “Windows protected your PC”. If you downloaded the file from this page, choose **More info**, then **Run anyway**.',
      },
    },
    android: {
      title: 'On Android (APK)',
      steps: [
        `Download ${fileLink(FILES.android)}, then open the file.`,
        'When Android asks, allow installing apps from this source, then go back and choose **Install**.',
      ],
      warning: {
        title: 'Android will ask again',
        text: 'SideView is not on Google Play, so Play Protect may offer a scan or show a warning. Only continue if you downloaded the file from this page.',
      },
      qr: 'Scan this code to open the page on your phone.',
      onPhone: 'On the PC, open this address to get the Windows version:',
    },
    web: {
      title: 'On iPhone, iPad & Web (Safari)',
      lead: 'On iPhone and iPad, SideView needs no App Store download — open the Web app in **Safari** and add it to your Home Screen for full-screen, app-like use.',
      openButton: 'Open SideView Web App',
      addressLabel: 'Web app address:',
      pickLabel: 'Choose Apple device',
      iphoneTab: 'iPhone (Safari)',
      ipadTab: 'iPad (Safari)',
      iphoneCaption: 'iPhone Safari',
      iphoneWhere: 'Bottom toolbar',
      iphonePointer: '▲ Tap the Share icon in the center of the bottom bar',
      iphoneCompactNote:
        'Tip: If Safari’s compact bar only shows **•••** at the bottom-right, tap **•••** first and choose **Share**. In landscape mode, Share is in the top bar.',
      ipadCaption: 'iPad Safari',
      ipadWhere: 'Top-right corner',
      ipadPointer: '▲ Tap the Share icon at the top-right of the address bar',
      steps: [
        `Open the [SideView Web App](${webUrl}) in **Safari** (or scan the QR code from **Without an app → Show the QR code** in Windows SideView). If it opened inside Messenger, Facebook, Zalo or Chrome, choose **Open in Safari** first.`,
        'Tap the **Share** button (square with an upward arrow) shown in the diagram alongside.',
        '**Scroll down** the Share sheet and tap **Add to Home Screen** (square with a `+` icon). If you don’t see it, tap **More** first.',
        'Tap **Add** at the top-right, then open the **SideView** icon from your Home Screen for full-screen display without scanning the QR code again.',
      ],
      androidWeb:
        'Using the Web app on Android (without APK): open in **Chrome**, tap **⋮** at the top-right → choose **Install app** or **Add to Home screen**.',
    },
    connect: {
      title: 'Connect for the first time',
      steps: [
        'Put both devices on the same Wi-Fi network, then open SideView on both. If Windows Firewall asks, allow SideView on private networks.',
        'On the PC, choose the phone under **Your devices**.',
        'Compare the 6-digit codes on the two screens. **Accept only if they match.** You do this once.',
        'Drag a window to the new screen.',
      ],
      usb: 'With a USB cable: turn on **USB debugging** in the phone’s Developer options, plug in the cable, then allow this computer.',
      browser: 'On another laptop, iPhone, iPad, or without installing an app: in Windows SideView, click **Show QR / Manual connect** under **Without an app**, then scan the QR code, enter the LAN address + 6-digit PIN in the other device’s browser, or copy the connection link.',
    },
    old: {
      title: 'Using SideView older than 0.2.24 on your phone?',
      text: 'Uninstall SideView from the phone once, install the new version, then pair again. From 0.2.24 on, SideView updates itself on the PC and on the phone, so you will not need to do this again.',
    },
  },
  news: {
    title: 'What’s new',
    titleFor: (version) => `What’s new in ${version}`,
    titleSaved: (version) => `What’s in ${version}`,
    released: 'Released',
    sizes: { windows: 'Windows version', android: 'Android version' },
    language: 'Release notes are written in Vietnamese.',
    saved: (checked) => `This page could not reach GitHub. This is the newest version it has seen, at ${checked}; there may be a newer one.`,
    missing: 'The notes for the newest version cannot be read right now. You can see them on GitHub.',
    all: 'See all versions',
  },
  footer: {
    note: 'This page does not track visitors.',
    webApp: 'Open Web App',
    checksums: 'File checksums (SHA-256)',
    releases: 'All releases',
    fonts: 'Font licenses',
  },
};

export const content = { vi, en };
export type Lang = keyof typeof content;

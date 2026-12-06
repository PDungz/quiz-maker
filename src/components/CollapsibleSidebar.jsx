import { ChevronLeftIcon, ChevronRightIcon, SlidersHorizontalIcon } from 'lucide-react'

// Lớp `right-*` cho <main> để chừa chỗ cho sidebar: mở = full 360px, thu gọn = thanh rail mỏng.
// Mobile luôn right-0 vì sidebar là drawer nổi đè lên nội dung.
export function sidebarOffsetClass(collapsed) {
  return collapsed ? 'md:right-sidebar-rail-w' : 'md:right-sidebar-w'
}

// Sidebar cấu hình bên phải, dùng chung cho Quiz / TOEIC / Kết quả đã lưu.
// - Nút tròn mũi tên nằm trên cạnh trái của sidebar để đóng/mở.
// - Desktop: thu gọn thành thanh rail mỏng. Có quickActions (vd các tab cấu hình chính) thì rail
//   hiện 1 icon riêng cho MỖI action, bấm vào icon nào gọi onClick của action đó RỒI mở sidebar —
//   giống activity bar, để nhảy thẳng đến đúng tab thay vì chỉ mở ra chung chung. Không có
//   quickActions thì rail chỉ hiện icon + tiêu đề dọc như cũ, bấm vào đâu cũng mở sidebar.
// - Mobile: drawer trượt ra/vào; khi đóng còn 1 nút tròn mũi tên ở mép phải màn hình.
// Nội dung (children) vẫn được giữ mounted khi thu gọn để không mất state.
export default function CollapsibleSidebar({ collapsed, onCollapsedChange, title, icon, quickActions, children }) {
  const toggle = () => onCollapsedChange(!collapsed)
  const toggleLabel = collapsed ? 'Mở thanh cài đặt' : 'Thu gọn thanh cài đặt'

  return (
    <>
      {!collapsed && (
        <div className="md:hidden fixed inset-0 bg-black/50 z-50" onClick={() => onCollapsedChange(true)} />
      )}

      {/* Mobile: drawer đóng hẳn (trượt ra ngoài màn hình) khi thu gọn, khác desktop (thu nhỏ
          thành rail hẹp) — nên quickActions ở đây là 1 cụm nút nổi dọc ở mép phải thay vì rail,
          mỗi nút vẫn mở drawer + nhảy đúng tab như trên desktop. Nút `‹` luôn có mặt dưới cùng để
          mở drawer không kèm nhảy tab nào. */}
      {collapsed && (
        <div
          className="md:hidden fixed z-40 right-0 flex flex-col gap-1.5"
          style={{ top: 'calc(var(--spacing-header-h) + 16px)' }}
        >
          {quickActions?.map(({ key, icon: actionIcon, label, onClick }) => (
            <button
              key={key}
              type="button"
              className="flex items-center justify-center size-9 rounded-l-full border border-r-0 bg-card text-muted-foreground shadow-md hover:text-foreground"
              title={label}
              aria-label={label}
              onClick={() => { onClick?.(); toggle() }}
            >
              {actionIcon}
            </button>
          ))}
          <button
            type="button"
            className="flex items-center justify-center size-9 rounded-l-full border border-r-0 bg-card text-muted-foreground shadow-md hover:text-foreground"
            title={toggleLabel}
            aria-label={toggleLabel}
            onClick={toggle}
          >
            <ChevronLeftIcon className="size-4" />
          </button>
        </div>
      )}

      <aside
        className={`fixed top-header-h right-0 h-[calc(100dvh-var(--spacing-header-h))] bg-card border-l z-[60] md:z-30 shadow-[-8px_0_24px_rgba(0,0,0,0.35)] md:shadow-none transition-[width,translate] duration-200 ${
          collapsed
            ? 'w-[min(86vw,360px)] translate-x-full md:translate-x-0 md:w-sidebar-rail-w'
            : 'w-[min(86vw,360px)] md:w-sidebar-w translate-x-0'
        }`}
        aria-label={title}
      >
        {/* Nút tròn trên cạnh trái sidebar */}
        <button
          type="button"
          className={`absolute z-10 top-4 left-0 -translate-x-1/2 items-center justify-center size-7 rounded-full border bg-card text-muted-foreground shadow-sm hover:text-foreground hover:bg-muted transition-colors ${
            collapsed ? 'hidden md:flex' : 'flex'
          }`}
          title={toggleLabel}
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          onClick={toggle}
        >
          {collapsed ? <ChevronLeftIcon className="size-4" /> : <ChevronRightIcon className="size-4" />}
        </button>

        {/* Desktop: thanh rail khi thu gọn */}
        {collapsed && quickActions?.length > 0 ? (
          <div className="hidden md:flex flex-col items-center gap-2 w-full h-full pt-14 px-1.5">
            {quickActions.map(({ key, icon: actionIcon, label, onClick }) => (
              <button
                key={key}
                type="button"
                className="flex items-center justify-center size-9 rounded-lg border bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
                title={label}
                aria-label={label}
                onClick={() => { onClick?.(); toggle() }}
              >
                {actionIcon}
              </button>
            ))}
          </div>
        ) : collapsed && (
          <button
            type="button"
            className="hidden md:flex flex-col items-center gap-3 w-full h-full pt-14 text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
            title={toggleLabel}
            onClick={toggle}
          >
            <span className="flex items-center justify-center size-8 rounded-lg bg-muted border text-base">
              {icon ?? <SlidersHorizontalIcon className="size-4" />}
            </span>
            <span className="text-xs font-semibold tracking-wide [writing-mode:vertical-rl] whitespace-nowrap">{title}</span>
          </button>
        )}

        <div
          className={`h-full flex-col *:shrink-0 overflow-y-auto overflow-x-hidden px-4 pt-4 pb-8 ${
            collapsed ? 'flex md:hidden' : 'flex'
          }`}
        >
          {children}
        </div>
      </aside>
    </>
  )
}

import AppKit
import QuartzCore
import SwiftUI
import ShiniCore

/// Body width excludes the two concave shoulders. All coordinates are points.
struct IslandForm: Equatable {
    var width: CGFloat
    var height: CGFloat
    var header: CGFloat
    var shoulder: CGFloat
    var radius: CGFloat
    var reveal: CGFloat
    var lift: CGFloat

    var size: CGSize { .init(width: width + 2 * shoulder, height: height) }

    func to(_ end: Self, at fraction: CGFloat) -> Self {
        func mix(_ a: CGFloat, _ b: CGFloat) -> CGFloat { a + (b - a) * fraction }
        return .init(width: mix(width, end.width), height: mix(height, end.height),
                     header: mix(header, end.header), shoulder: mix(shoulder, end.shoulder),
                     radius: mix(radius, end.radius), reveal: mix(reveal, end.reveal),
                     lift: mix(lift, end.lift))
    }

    /// The brief acceleration and long deceleration never go past the target.
    static func curve(_ t: CGFloat) -> CGFloat {
        let u = 1 - min(1, max(0, t))
        return 1 - u * u * u * u * (1 + 3 * t)
    }
}

struct IslandLayout {
    let docked: Bool
    let gap: CGFloat
    let rail: CGFloat
    let fullWidth: CGFloat
    let compactWidth: CGFloat
    let details: CGFloat

    init(settings: OverlayPreferences, notch: CGFloat, safeTop: CGFloat,
         side: CGFloat, details: CGFloat, limit: CGFloat) {
        docked = safeTop > 0 && notch > 0 && settings.floatingIsland != true
        gap = docked ? notch + 6 : 0
        let scale = min(1.4, max(0.9, settings.width))
        let vertical = min(1.45, max(0.85, settings.height))
        rail = ceil(docked ? max(safeTop + 1, 32 * vertical) : max(33, 37 * vertical))
        compactWidth = ceil(docked ? gap + 2 * max(side, side * scale) : max(150, (side * 2 + 42) * scale))
        fullWidth = ceil(min(limit - 46, max(368, compactWidth + 26, 398 * scale, gap + 188)))
        self.details = details
    }

    func form(open: Bool, peek: Bool) -> IslandForm {
        let header = open ? max(42, rail + 5) : rail + (peek ? 6 : 0)
        return .init(width: open ? fullWidth : compactWidth + (peek ? 26 : 0),
                     height: header + (open ? details : 0), header: header,
                     shoulder: docked ? (open ? 18 : (peek ? 10 : 6)) : 0,
                     radius: open ? 25 : (docked ? (peek ? 18 : 14) : header / 2),
                     reveal: open ? 1 : 0, lift: (peek || open) ? 1 : 0)
    }
}

/// A custom outline keeps the black lip tangent to the menu bar and the sides
/// throughout expansion. Displays without a cutout use a free-standing capsule.
struct IslandOutline: Shape {
    let shoulder: CGFloat
    let radius: CGFloat

    func path(in r: CGRect) -> Path {
        let s = shoulder, bottom = min(radius, r.height / 2)
        guard s > 0 else { return RoundedRectangle(cornerRadius: bottom, style: .continuous).path(in: r) }
        let left = r.minX + s, right = r.maxX - s
        var path = Path()
        path.move(to: .init(x: r.minX, y: r.minY))
        path.addCurve(to: .init(x: left, y: r.minY + s),
                      control1: .init(x: left - s * 0.32, y: r.minY),
                      control2: .init(x: left, y: r.minY + s * 0.32))
        path.addLine(to: .init(x: left, y: r.maxY - bottom))
        path.addCurve(to: .init(x: left + bottom, y: r.maxY),
                      control1: .init(x: left, y: r.maxY - bottom * 0.36),
                      control2: .init(x: left + bottom * 0.36, y: r.maxY))
        path.addLine(to: .init(x: right - bottom, y: r.maxY))
        path.addCurve(to: .init(x: right, y: r.maxY - bottom),
                      control1: .init(x: right - bottom * 0.36, y: r.maxY),
                      control2: .init(x: right, y: r.maxY - bottom * 0.36))
        path.addLine(to: .init(x: right, y: r.minY + s))
        path.addCurve(to: .init(x: r.maxX, y: r.minY),
                      control1: .init(x: right, y: r.minY + s * 0.32),
                      control2: .init(x: right + s * 0.32, y: r.minY))
        path.closeSubpath()
        return path
    }
}

@MainActor
final class CameraPanel: NSPanel {
    let motion = IslandMotion()
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { false }
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect { frameRect }
}

/// Keep the window top-centred. Expand the backing surface once before the
/// animation and reclaim transparent hit area only after the last frame.
/// No display link, timer or offscreen animation remains running at rest.
@MainActor
final class IslandMotion: NSObject, ObservableObject {
    @Published private(set) var current = IslandForm(width: 152, height: 37, header: 37,
                                                    shoulder: 0, radius: 18.5, reveal: 0, lift: 0)
    private(set) var layout = IslandLayout(settings: .init(), notch: 0, safeTop: 0, side: 54, details: 55, limit: 900)
    private(set) var destination: IslandForm?
    private weak var panel: NSPanel?
    private var start: IslandForm?
    private var anchor = NSPoint.zero
    private var bounds = NSRect.zero
    private var drag: (mouse: NSPoint, anchor: NSPoint)?
    private var link: CADisplayLink?
    private var startTime: CFTimeInterval = 0
    private var duration: Double = 0
    private var envelope = NSSize.zero
    var isDragging: Bool { drag != nil }

    func place(panel: CameraPanel, screen: NSScreen, layout: IslandLayout, goal: IslandForm,
               preferences: OverlayPreferences) {
        self.panel = panel
        let newScreen = screen.frame != bounds
        let snap = destination == nil || !panel.isVisible || newScreen || self.layout.docked != layout.docked
        self.layout = layout
        bounds = screen.frame
        if snap { drag = nil }
        if layout.docked {
            let x = ((screen.auxiliaryTopLeftArea?.maxX ?? screen.frame.midX) +
                     (screen.auxiliaryTopRightArea?.minX ?? screen.frame.midX)) / 2
            anchor = NSPoint(x: x, y: screen.frame.maxY)
        } else if drag == nil {
            let safe = screen.visibleFrame
            anchor = constrained(.init(x: safe.minX + (preferences.islandX ?? 0.5) * safe.width,
                                       y: safe.maxY - (preferences.islandY ?? 0) * safe.height), in: safe)
        }
        let reduced = NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
        if snap || reduced {
            settle(goal)
        } else if destination != goal {
            let big = abs(current.reveal - goal.reveal) > 0.01
            duration = big ? (goal.reveal > current.reveal ? 0.42 : 0.44) : 0.23
            startTime = CACurrentMediaTime()
            start = current
            destination = goal
            envelope = CGSize(width: max(current.size.width, goal.size.width), height: max(current.height, goal.height))
            position()
            if link == nil {
                let display = panel.displayLink(target: self, selector: #selector(step(_:)))
                display.add(to: .main, forMode: .common)
                link = display
            }
        } else { position() }
        if !panel.isVisible { panel.orderFrontRegardless() }
    }

    private func settle(_ goal: IslandForm) {
        link?.invalidate()
        link = nil
        start = nil
        destination = goal
        if current != goal { current = goal }
        envelope = goal.size
        position()
    }

    @objc private func step(_ displayLink: CADisplayLink) {
        guard let start, let destination else { return }
        let t = (CACurrentMediaTime() - startTime) / duration
        if t >= 1 { settle(destination) }
        else { current = start.to(destination, at: IslandForm.curve(t)) }
    }

    func hide() {
        link?.invalidate()
        link = nil
        drag = nil
        destination = nil
        start = nil
        panel?.orderOut(nil)
    }

    private func position() {
        guard let panel else { return }
        let w = ceil(envelope.width / 2) * 2, h = ceil(envelope.height)
        let rect = NSRect(x: round(anchor.x - w / 2), y: round(anchor.y - h), width: w, height: h)
        if panel.frame != rect { panel.setFrame(rect, display: false) }
    }

    private func constrained(_ point: NSPoint, in visible: NSRect) -> NSPoint {
        let pad = layout.fullWidth / 2 + 8
        let x = abs(point.x - visible.midX) < 10 ? visible.midX : point.x
        return NSPoint(x: min(visible.maxX - pad, max(visible.minX + pad, x)),
                       y: min(visible.maxY - 9, max(visible.minY + 222, point.y)))
    }

    func move() {
        guard !layout.docked, let screen = panel?.screen else { return }
        let point = NSEvent.mouseLocation
        if drag == nil { drag = (point, anchor) }
        guard let drag else { return }
        anchor = constrained(.init(x: drag.anchor.x + point.x - drag.mouse.x,
                                   y: drag.anchor.y + point.y - drag.mouse.y), in: screen.visibleFrame)
        position()
    }

    func commit(_ model: Workspace) {
        guard drag != nil, let visible = panel?.screen?.visibleFrame else { return }
        drag = nil
        var layout = model.prefs.layout
        layout.islandX = (anchor.x - visible.minX) / max(1, visible.width)
        layout.islandY = (visible.maxY - anchor.y) / max(1, visible.height)
        model.prefs.layout = layout
    }
}

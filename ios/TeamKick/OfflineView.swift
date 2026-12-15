import UIKit

// 인터넷이 끊겨 팀킥을 못 불러왔을 때 덮는 화면. 가짜 데이터를 보여주지 않고 다시 시도만 하게 한다.
final class OfflineView: UIView {
    var onRetry: (() -> Void)?

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = .systemBackground

        let icon = UIImageView(image: UIImage(systemName: "wifi.slash"))
        icon.tintColor = .secondaryLabel
        icon.contentMode = .scaleAspectFit
        icon.preferredSymbolConfiguration = UIImage.SymbolConfiguration(pointSize: 44, weight: .regular)

        let title = UILabel()
        title.text = "인터넷에 연결되지 않았어요"
        title.font = .systemFont(ofSize: 20, weight: .bold)
        title.textAlignment = .center

        let body = UILabel()
        body.text = "연결을 확인한 뒤 다시 시도해 주세요."
        body.font = .systemFont(ofSize: 15)
        body.textColor = .secondaryLabel
        body.textAlignment = .center
        body.numberOfLines = 0

        var config = UIButton.Configuration.filled()
        config.title = "다시 시도"
        config.baseBackgroundColor = Theme.green
        config.cornerStyle = .medium
        config.contentInsets = NSDirectionalEdgeInsets(top: 12, leading: 28, bottom: 12, trailing: 28)
        let button = UIButton(configuration: config)
        button.addAction(UIAction { [weak self] _ in self?.onRetry?() }, for: .touchUpInside)

        let stack = UIStackView(arrangedSubviews: [icon, title, body, button])
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 14
        stack.setCustomSpacing(26, after: body)
        stack.translatesAutoresizingMaskIntoConstraints = false
        addSubview(stack)
        NSLayoutConstraint.activate([
            stack.centerYAnchor.constraint(equalTo: centerYAnchor),
            stack.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 32),
            stack.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -32),
        ])
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }
}

enum Theme {
    // 웹의 .bottom-nav button.active 색(#138a50)과 맞춘다.
    static let green = UIColor(red: 0x13 / 255.0, green: 0x8a / 255.0, blue: 0x50 / 255.0, alpha: 1)
}

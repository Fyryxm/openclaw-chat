import SwiftUI

struct SettingsView: View {
    @EnvironmentObject var viewModel: ChatViewModel
    @Environment(\.dismiss) private var dismiss
    
    @AppStorage("serverURL") private var serverURL: String = "ws://127.0.0.1:18790"
    
    var body: some View {
        NavigationStack {
            Form {
                Section("服务器") {
                    HStack {
                        Text("地址")
                        Spacer()
                        TextField("ws://...", text: $serverURL)
                            .multilineTextAlignment(.trailing)
                            .autocapitalization(.none)
                            .autocorrectionDisabled()
                    }
                    
                    HStack {
                        Text("状态")
                        Spacer()
                        if viewModel.isConnected {
                            Label("已连接", systemImage: "checkmark.circle.fill")
                                .foregroundColor(.green)
                        } else {
                            Label("未连接", systemImage: "xmark.circle.fill")
                                .foregroundColor(.red)
                        }
                    }
                    
                    Button("重新连接") {
                        viewModel.connect()
                    }
                }
                
                Section("会话") {
                    ForEach(viewModel.sessions) { session in
                        HStack {
                            VStack(alignment: .leading) {
                                Text(session.title)
                                    .font(.subheadline)
                                
                                if let lastMessage = session.lastMessage {
                                    Text(lastMessage)
                                        .font(.caption)
                                        .foregroundColor(.secondary)
                                        .lineLimit(1)
                                }
                            }
                            
                            Spacer()
                            
                            if viewModel.currentSession?.id == session.id {
                                Image(systemName: "checkmark")
                                    .foregroundColor(.blue)
                            }
                        }
                        .contentShape(Rectangle())
                        .onTapGesture {
                            viewModel.selectSession(session)
                        }
                    }
                    .onDelete { indexSet in
                        indexSet.forEach { viewModel.deleteSession(viewModel.sessions[$0]) }
                    }
                }
                
                Section {
                    Button("新建会话") {
                        viewModel.createNewSession()
                    }
                }
                
                Section {
                    Button("完成") {
                        dismiss()
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .navigationTitle("设置")
            .navigationBarTitleDisplayMode(.inline()
        }
    }
}

#Preview {
    SettingsView()
        .environmentObject(ChatViewModel())
}
import SwiftUI

struct ContentView: View {
    @EnvironmentObject var viewModel: ChatViewModel
    @State private var inputText: String = ""
    @State private var showingSettings: Bool = false
    
    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                // 主聊天窗口
                ScrollViewReader { proxy in
                    ScrollView {
                        LazyVStack(spacing: 12) {
                            ForEach(viewModel.messages) { message in
                                MessageBubble(message: message)
                                    .id(message.id)
                            }
                            
                            if viewModel.isLoading {
                                HStack {
                                    ProgressView()
                                        .scaleEffect(0.8)
                                    Text("OpenClaw 正在思考...")
                                        .font(.caption)
                                        .foregroundColor(.secondary)
                                }
                                .padding()
                            }
                        }
                        .padding()
                    }
                    .onChange(of: viewModel.messages.count) { _ in
                        withAnimation {
                            proxy.scrollTo(viewModel.messages.last?.id, anchor: .bottom)
                        }
                    }
                }
                
                // 输入区
                VStack(spacing: 0) {
                    Divider()
                    
                    HStack(alignment: .bottom, spacing: 12) {
                        // 附件按钮
                        Button(action: { /* TODO: 文件选择 */ }) {
                            Image(systemName: "paperclip")
                                .font(.title3)
                                .foregroundColor(.secondary)
                        }
                        
                        // 语音按钮
                        Button(action: { /* TODO: 语音录制 */ }) {
                            Image(systemName: "mic")
                                .font(.title3)
                                .foregroundColor(.secondary)
                        }
                        
                        // 输入框
                        TextEditor(text: $inputText)
                            .frame(minHeight: 36, maxHeight: 120)
                            .padding(8)
                            .background(Color(.systemGray6))
                            .cornerRadius(18)
                            .overlay(
                                RoundedRectangle(cornerRadius: 18)
                                    .stroke(Color(.systemGray4), lineWidth: 0.5)
                            )
                        
                        // 发送按钮
                        Button(action: sendMessage) {
                            Image(systemName: "arrow.up.circle.fill")
                                .font(.title)
                                .foregroundColor(inputText.isEmpty ? .secondary : .blue)
                        }
                        .disabled(inputText.isEmpty || viewModel.isLoading)
                    }
                    .padding(.horizontal)
                    .padding(.vertical, 8)
                }
                
                // 会话块
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 12) {
                        ForEach(viewModel.sessions) { session in
                            SessionBlock(session: session, 
                                          isSelected: viewModel.currentSession?.id == session.id)
                                .onTapGesture {
                                    viewModel.selectSession(session)
                                }
                        }
                        
                        // 新建会话按钮
                        Button(action: { viewModel.createNewSession() }) {
                            VStack {
                                Image(systemName: "plus.circle")
                                    .font(.title2)
                                Text("新建")
                                    .font(.caption2)
                            }
                            .foregroundColor(.blue)
                            .frame(width: 80, height: 80)
                            .background(Color(.systemGray6))
                            .cornerRadius(12)
                        }
                    }
                    .padding(.horizontal)
                    .padding(.vertical, 8)
                }
                .frame(height: 100)
                .background(Color(.systemBackground))
            }
            .navigationTitle("OpenClaw")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button(action: { showingSettings = true }) {
                        Image(systemName: "gearshape")
                    }
                }
            }
            .sheet(isPresented: $showingSettings) {
                SettingsView()
                    .environmentObject(viewModel)
            }
        }
    }
    
    private func sendMessage() {
        guard !inputText.isEmpty else { return }
        let text = inputText
        inputText = ""
        viewModel.send(text)
    }
}

#Preview {
    ContentView()
        .environmentObject(ChatViewModel())
}
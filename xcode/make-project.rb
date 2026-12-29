# CI 전용. Xcode의 새 iOS App과 같은 설정으로 프로젝트를 만들어 붙여넣은 코드를 시험합니다.
require 'xcodeproj'

Dir.chdir(__dir__)
File.write('TestApp.swift', "import SwiftUI\n\n@main\nstruct TestApp: App {\n    var body: some Scene {\n        WindowGroup { ContentView() }\n    }\n}\n")
project = Xcodeproj::Project.new('Banana.xcodeproj')
common = { 'SWIFT_VERSION' => '5.0', 'GENERATE_INFOPLIST_FILE' => 'YES', 'CODE_SIGNING_ALLOWED' => 'NO',
           'SWIFT_DEFAULT_ACTOR_ISOLATION' => 'MainActor', 'SWIFT_APPROACHABLE_CONCURRENCY' => 'YES' }
app = project.new_target(:application, 'Banana', :ios, '17.0')
app.add_file_references(%w[TestApp.swift ContentView.swift].map { |f| project.main_group.new_file(f) })
app.build_configurations.each do |c|
  c.build_settings.merge!(common, 'PRODUCT_BUNDLE_IDENTIFIER' => 'test.banana', 'INFOPLIST_KEY_UILaunchScreen_Generation' => 'YES',
                                  'INFOPLIST_KEY_NSMicrophoneUsageDescription' => 'mic', 'INFOPLIST_KEY_NSSpeechRecognitionUsageDescription' => 'speech')
end
tests = project.new_target(:ui_test_bundle, 'BananaUITests', :ios, '17.0')
tests.add_dependency(app)
tests.add_file_references([project.main_group.new_file('UITests/MicUITests.swift')])
tests.build_configurations.each { |c| c.build_settings.merge!(common, 'PRODUCT_BUNDLE_IDENTIFIER' => 'test.banana.uitests', 'TEST_TARGET_NAME' => 'Banana') }
project.save
scheme = Xcodeproj::XCScheme.new
scheme.configure_with_targets(app, tests)
scheme.save_as(project.path, 'Banana', true)

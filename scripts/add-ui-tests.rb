# CI에서만 씁니다. 화면 테스트 대상을 Xcode 프로젝트에 붙입니다.
require 'xcodeproj'

project = Xcodeproj::Project.open('ios/App/App.xcodeproj')
app = project.targets.find { |t| t.name == 'App' }
tests = project.new_target(:ui_test_bundle, 'AppUITests', :ios, '15.0')
tests.add_dependency(app)
file = project.new_group('AppUITests', 'AppUITests').new_file('MicUITests.swift')
tests.add_file_references([file])
tests.build_configurations.each do |c|
  c.build_settings.merge!('TEST_TARGET_NAME' => 'App', 'SWIFT_VERSION' => '5.0', 'GENERATE_INFOPLIST_FILE' => 'YES',
                          'PRODUCT_BUNDLE_IDENTIFIER' => 'io.github.gunnerhugh.bananaspeak.uitests')
end
project.save

scheme = Xcodeproj::XCScheme.new
scheme.configure_with_targets(app, tests)
scheme.save_as(project.path, 'AppUITests', true)

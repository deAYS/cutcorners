require "tmpdir"
require_relative "../lib/linker"

RSpec.describe Linker do
  it "creates a symlink pointing at the target" do
    skip "symlinks need elevated privileges on Windows CI" if Gem.win_platform?

    Dir.mktmpdir do |dir|
      target = File.join(dir, "a.txt")
      File.write(target, "hi")
      path = Linker.link(target, File.join(dir, "b.txt"))
      expect(File.readlink(path)).to eq(target)
    end
  end
end

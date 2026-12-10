require "fileutils"

module Linker
  def self.link(target, path)
    FileUtils.ln_s(target, path, force: true)
    path
  end
end

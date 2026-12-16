use super::state::{log_path, tz_name};
use crate::utils::time;
use std::fs::{self, File};
use std::path::{Path, PathBuf};

/// Arsipkan `warnet.log` ke `archives/warnet_<stamp>.log.gz`, sisakan `max_archives` arsip terbaru.
pub fn archive(max_archives: usize) -> anyhow::Result<Option<PathBuf>> {
    let path = log_path();
    if !path.exists() {
        return Ok(None);
    }
    let dir = path.parent().unwrap_or(Path::new(".")).join("archives");
    fs::create_dir_all(&dir)?;
    let stamp = time::now_local(tz_name())
        .format("%Y%m%d_%H%M%S")
        .to_string();
    let target = dir.join(format!("warnet_{stamp}.log.gz"));
    let mut input = File::open(&path)?;
    let mut out =
        flate2::write::GzEncoder::new(File::create(&target)?, flate2::Compression::default());
    std::io::copy(&mut input, &mut out)?;
    out.finish()?;
    File::create(&path)?;

    let mut archives: Vec<PathBuf> = fs::read_dir(&dir)?
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.extension().map(|e| e == "gz").unwrap_or(false))
        .collect();
    archives.sort();
    while archives.len() > max_archives {
        let _ = fs::remove_file(archives.remove(0));
    }
    Ok(Some(target))
}

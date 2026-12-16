use super::support::{get_memory_mb, CpuSample, KUNCI};
use axum::http::StatusCode;
use serde_json::json;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

pub(super) async fn run_stress(client: reqwest::Client, target_url: String, num_cores: usize) {
    // Baseline Metrik
    let mem_start = get_memory_mb();
    let _cpu_sample_start = CpuSample::capture();
    let test_duration = Duration::from_secs(15); // Uji 15 detik kontinu (15.000 requests)

    println!("\n>>> Tahap 2: SUSTAINED STRESS TEST 1.000 PC POLLING 1 DETIK");
    println!(
        "Durasi: {:?}, Target Total: ~15.000 requests (1.000 req/detik)",
        test_duration
    );

    let sukses_count = Arc::new(AtomicUsize::new(0));
    let gagal_count = Arc::new(AtomicUsize::new(0));
    let total_latency_ms = Arc::new(AtomicUsize::new(0));
    let max_latency_ms = Arc::new(AtomicUsize::new(0));

    let _stop_signal = Arc::new(tokio::sync::Notify::new());
    let mut handles = Vec::with_capacity(1000);

    let _start_instant = Instant::now();

    for i in 1..=1000 {
        let b3 = (i / 254) % 254;
        let b4 = (i % 254) + 1;
        let ip = format!("192.168.{}.{}", b3, b4);
        let mac = format!("00:1A:2B:3C:{:02X}:{:02X}", b3, b4);
        let client_clone = client.clone();
        let url_clone = target_url.clone();
        let sukses_ref = sukses_count.clone();
        let gagal_ref = gagal_count.clone();
        let lat_ref = total_latency_ms.clone();
        let max_lat_ref = max_latency_ms.clone();

        // Stagger inisiasi dalam 1000ms pertama agar merata 1000 req/sec
        let initial_delay = Duration::from_millis(i as u64 % 1000);

        let h = tokio::spawn(async move {
            tokio::time::sleep(initial_delay).await;
            let mut interval = tokio::time::interval(Duration::from_millis(1000));

            loop {
                interval.tick().await;

                let t0 = Instant::now();
                let res = client_clone
                    .post(&url_clone)
                    .header("x-client-key", KUNCI)
                    .header("cf-connecting-ip", &ip)
                    .header("host", "127.0.0.1")
                    .json(&json!({
                        "ip_address": ip,
                        "mac_address": mac,
                        "role": "client"
                    }))
                    .send()
                    .await;

                let elapsed_ms = t0.elapsed().as_millis() as usize;

                match res {
                    Ok(r) if r.status() == StatusCode::OK => {
                        sukses_ref.fetch_add(1, Ordering::Relaxed);
                        lat_ref.fetch_add(elapsed_ms, Ordering::Relaxed);
                        max_lat_ref.fetch_max(elapsed_ms, Ordering::Relaxed);
                    }
                    _ => {
                        gagal_ref.fetch_add(1, Ordering::Relaxed);
                    }
                }

                if t0.elapsed() > Duration::from_secs(16) {
                    break;
                }
            }
        });
        handles.push(h);
    }

    // Monitor CPU & RAM secara berkala selama tes berjalan
    let mut mem_samples = Vec::new();
    let mut cpu_samples = Vec::new();
    let mut last_cpu = CpuSample::capture();

    let monitor_ticks = 15;
    for tick in 1..=monitor_ticks {
        tokio::time::sleep(Duration::from_secs(1)).await;
        let mem = get_memory_mb();
        mem_samples.push(mem);

        let curr_cpu = CpuSample::capture();
        let cpu_pct = last_cpu.calculate_cpu_pct(&curr_cpu);
        cpu_samples.push(cpu_pct);
        last_cpu = curr_cpu;

        let cur_sukses = sukses_count.load(Ordering::Relaxed);
        let cur_gagal = gagal_count.load(Ordering::Relaxed);
        println!(
            "Detik #{:02} | Sukses: {:5} req | Gagal: {} | RAM: {:.2} MB | CPU: {:.1}%",
            tick, cur_sukses, cur_gagal, mem, cpu_pct
        );
    }

    // Abort client tasks
    for h in handles {
        h.abort();
    }

    let total_sukses = sukses_count.load(Ordering::Relaxed);
    let total_gagal = gagal_count.load(Ordering::Relaxed);
    let total_req = total_sukses + total_gagal;
    let avg_lat = if total_sukses > 0 {
        (total_latency_ms.load(Ordering::Relaxed) as f64) / (total_sukses as f64)
    } else {
        0.0
    };
    let peak_lat = max_latency_ms.load(Ordering::Relaxed);

    let avg_cpu: f64 = cpu_samples.iter().sum::<f64>() / (cpu_samples.len().max(1) as f64);
    let peak_cpu: f64 = cpu_samples.iter().cloned().fold(0.0, f64::max);
    let avg_mem: f64 = mem_samples.iter().sum::<f64>() / (mem_samples.len().max(1) as f64);
    let peak_mem: f64 = mem_samples.iter().cloned().fold(0.0, f64::max);

    println!("\n================ HASIL AKHIR STRESS TEST 1.000 PC ================");
    println!("Total Waktu Pengujian : 15 Detik");
    println!("Total Request Masuk   : {} requests", total_req);
    println!(
        "Throughput Aktual     : {:.1} RPS (Target: 1.000 RPS)",
        (total_req as f64) / 15.0
    );
    println!(
        "Tingkat Keberhasilan  : {} / {} ({:.2}%)",
        total_sukses,
        total_req,
        (total_sukses as f64 / total_req.max(1) as f64) * 100.0
    );
    println!("Total Gagal / Drop    : {}", total_gagal);
    println!("Rata-rata Latensi     : {:.2} ms", avg_lat);
    println!("Puncak Latensi        : {} ms", peak_lat);
    println!(
        "Penggunaan RAM        : Awal: {:.2} MB | Rata-rata: {:.2} MB | Puncak: {:.2} MB",
        mem_start, avg_mem, peak_mem
    );
    println!(
        "Penggunaan CPU        : Rata-rata: {:.1}% | Puncak: {:.1}% (dari {} Cores)",
        avg_cpu, peak_cpu, num_cores
    );
    println!("===================================================================\n");

    assert!(
        total_sukses > 10000,
        "Minimal 10.000 requests harus berhasil diproses!"
    );
    assert_eq!(total_gagal, 0, "Tidak boleh ada request yang gagal/drop!");
    assert!(avg_lat < 50.0, "Rata-rata latensi harus di bawah 50ms!");
}

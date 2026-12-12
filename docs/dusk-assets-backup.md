# 素材备份恢复

以下 13 文件位于用户 Google Drive 根目录，仅有账户权限的用户可以访问。下载每项并按 part-00 到 part-12 原名保存至同一目录，逐项 SHA-256 校验，再执行 `cat dusk-creative.part-* > dusk-creative-archive.tar.gz` 和 `tar -xzf dusk-creative-archive.tar.gz`。合并文件 SHA-256 `3f1026c5029cb6c0133ba63daaf656869fd516500e0a568b7e5a6f3ec5d14aef`。本地通过 gzip -t，Drive 返回的每个 SHA-256 均与本地一致，已测试最后一片下载接口。

- [dusk-creative.part-00](https://drive.google.com/file/d/1PkvJnsDod3euv9Cl8H46K2tj8fzqEVee/view) `3097bae3cb550062ebafdf4b2d02a52b754d95a4aa6029310a91c5d093104e7d`
- [dusk-creative.part-01](https://drive.google.com/file/d/1RgmYXVB12Ii9y3dFY_5KrLmSUYJFeObq/view) `0e4057cf6009de8e5d61de1c9d766af7e1d3decafa752185bb0bd8346ec7ba11`
- [dusk-creative.part-02](https://drive.google.com/file/d/1vzU4vkmJkdq3L6xZcgl_B-NtNUAC-oyr/view) `53e7353572957755f055ca3fe1089fe0f606e33ecf0b62724be225b16d8e182b`
- [dusk-creative.part-03](https://drive.google.com/file/d/1O0v4ay7OMI-wLCUfhUD0DUVeTgRJUYVE/view) `3d593f6f651a939eb2d6809be41142198b08b940a6ad9d32af962f6c60f3cbc9`
- [dusk-creative.part-04](https://drive.google.com/file/d/1vxMxnfvpFLK8a8wbVUPg4sznaGqTROOR/view) `975adc8feb122258682812fda77dffa79a6b192599c1d3da4eca4d58f8322b30`
- [dusk-creative.part-05](https://drive.google.com/file/d/1R3rqYWwwsVQQerevKzlLOscICHmD2Vmn/view) `f38d1cfa1c6c958a4366da5ef6125913f5a97b90d142b8cc1d2499502d6aca20`
- [dusk-creative.part-06](https://drive.google.com/file/d/1j7SuCFYcc0puUsMtj2oFf3E-ghaMLbV-/view) `ac6fcc8797c371063263bd882192b43426d71983c9fade0ca238894a961ce147`
- [dusk-creative.part-07](https://drive.google.com/file/d/1m-9rNM3-h-Rk_C1S0dUTtf-1jL6B2wF4/view) `e8cf17425be941f945f00dd5e444dc416acb580234815235a3b450715431f24b`
- [dusk-creative.part-08](https://drive.google.com/file/d/1WJHZ250w26jX5xJZ7wRUtSYqQ1PRstyS/view) `6a16fdc15449ce74d01eb1f9375390d251c9dc53b379837394b7191ca0e6dba9`
- [dusk-creative.part-09](https://drive.google.com/file/d/16TwjlFzpEkbXyiObVYH5Ia9Rr8JQOWr-/view) `f49b4aba39113253ad10954a2f944a92627d929f1fd8dd0e79f882532bde41cf`
- [dusk-creative.part-10](https://drive.google.com/file/d/17IOBRz3Krafeo_qVgcswR5GK2WVyRPVa/view) `cded3a27cad5fc4a1467940fa300b642640c43cab469e9dfb1f3fd631b6d866d`
- [dusk-creative.part-11](https://drive.google.com/file/d/11SLoOKVJGxP1mwFue1M2DV8f0KQZpbeD/view) `81561c476cafc065aa643a2e82b885d9f7393be448bb999bdc26ae5c3d512159`
- [dusk-creative.part-12](https://drive.google.com/file/d/18Pjs1AlZdpM02vbXJPbkAb_mHoh1x9qN/view) `25a16e654f244390c5e24fb7ff05c10b9be1d03903d880d2913a677f8cfd72a8`

包含 generated_images、用户原音乐附件、11 个历史验收目录、最终实录、Blender/PSD 原始文件、混合模型、素材处理脚本、相关 Skills。未含 3.5 GB 语音工具安装环境、其余 scratch 原始录制缓存。运行网站仍需单独恢复 Git 仓库。

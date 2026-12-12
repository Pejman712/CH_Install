# CH_Intall

Chess Hallucination Noir installers for Windows and Ubuntu, including the playable Demo.

## Download

Download **one installer** for your operating system:

| System | Installer |
| --- | --- |
| Windows 10 / 11, x64 | [Download Windows installer](https://github.com/Pejman712/CH_Intall/raw/refs/heads/main/ChessHallucinationNoir-2026.12.12.1-Windows-x64-Setup.exe) · 242 MB |
| Ubuntu Desktop 22.04+, amd64 | [Download Ubuntu package](https://github.com/Pejman712/CH_Intall/raw/refs/heads/main/ChessHallucinationNoir-2026.12.12.1-Ubuntu-amd64.deb) · 235 MB |

Release **2026.12.12.1**. The complete game and runtime are included; players do not need Godot, Python, Git, or Git LFS to install a downloaded package.

## Install

**Windows:** Open the downloaded `Windows-x64-Setup.exe` and follow the wizard. Installation is for your account.

**Ubuntu:** Open the downloaded `.deb` with your software installer, or run this if the file is in Downloads:

```bash
sudo apt install ~/Downloads/ChessHallucinationNoir-2026.12.12.1-Ubuntu-amd64.deb
```

Launch **Chess Hallucination Noir** from your applications menu. Choose **Start → Demo** for an 18-second live opening followed by a playable session capped at 15 minutes. Your normal campaign save remains intact.

See [INSTALL.txt](INSTALL.txt) for requirements, saved-game locations, updating and removal. Package checksums are in [SHA256SUMS.txt](SHA256SUMS.txt).

## Repository downloads

The installers are tracked with Git LFS because they exceed GitHub's regular file-size limit. The direct installer links above are intended for players. To clone the complete repository with Git:

```bash
git lfs install
git clone https://github.com/Pejman712/CH_Intall.git
```

If a clone contains small text pointers instead of the installers, install Git LFS and run `git lfs pull` inside the clone. Use the individual installer links rather than the repository's source-code ZIP.

The repository contains installation packages and instructions. Third-party notices are bundled with each installer.

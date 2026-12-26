# Installation

There is no installer. Every application is one `.exe` file that you download and run.

## 1. Choose Your File

- **Windows x64**: Windows 10 or 11, 64-bit. This is right for almost every PC.
- **Windows x32**: Windows 10, 32-bit.
- **Windows 7 x64** and **Windows 7 x32**: Windows 7, 8 or 8.1.

To see which Windows you have, press the Windows key and Pause, or open Settings, System, About, and look at "System type". The Windows 7 files are the same program and the same version, built for older systems.

## 2. Download It

1. Open [Downloads](page:downloads) and find the application.
2. Press the button of your Windows. The file comes straight from the GitHub release of that application.
3. Keep the file in a folder of its own, for example `C:\CM Tools`.

## 3. Run It

Double-click the file. The first start can take a few seconds, because a portable program unpacks itself.

The files are not digitally signed, so Windows may show "Windows protected your PC". If you downloaded the file from this site or from the GitHub page of the application, choose **More info** and then **Run anyway**.

## 4. Update Or Remove It

To update, download the new version and delete the old file. To remove an application, delete its file.

## Check A Download

Under each application in [Downloads](page:downloads) there is a list of SHA-256 checksums. In PowerShell, this command shows the number of your file:

```
Get-FileHash "C:\CM Tools\CM.Scout.x64.exe"
```

If the two numbers are the same, the file is exactly the one on GitHub.

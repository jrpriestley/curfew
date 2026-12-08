import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The TV link (with its key) stays out of git: tv/local.properties, from
// `sudo curfew tv-link` on homehub.
val local = Properties().apply {
    rootProject.file("local.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
}
val tvUrl: String = local.getProperty("curfew.tvUrl")
    ?: error("Set curfew.tvUrl in tv/local.properties: run `sudo curfew tv-link` on homehub")

android {
    namespace = "house.homehub.curfew.tv"
    compileSdk = 34

    defaultConfig {
        applicationId = "house.homehub.curfew.tvapp"
        minSdk = 25 // Fire OS 6; the 2-Series runs Fire OS 7 or 8
        targetSdk = 34
        versionCode = 15
        versionName = "1.11.1"
        buildConfigField("String", "TV_URL", "\"$tvUrl\"")
        // curfew.debug=true opens the page to Chrome's inspector over adb (off by default).
        buildConfigField("boolean", "INSPECT", local.getProperty("curfew.debug", "false"))
    }
    buildFeatures { buildConfig = true }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("debug") // sideloaded, never on a store
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

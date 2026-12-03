plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.englishquest.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.englishquest.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 22
        versionName = "2.11"
    }

    signingConfigs {
        create("quest") {
            storeFile = file("englishquest.jks")
            storePassword = "englishquest"
            keyAlias = "englishquest"
            keyPassword = "englishquest"
        }
    }

    buildTypes {
        debug {
            signingConfig = signingConfigs.getByName("quest")
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
            signingConfig = signingConfigs.getByName("quest")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

// The app UI is a generated asset. Android Gradle wires every consumer, including
// lint, to this task output, so nothing reads the folder before the copy finishes.
val repoRootPath = rootProject.projectDir.parentFile.absolutePath
androidComponents {
    onVariants { variant ->
        val copyWebAssets = tasks.register<CopyWebAssetsTask>("copy${variant.name}WebAssets") {
            sourceRootPath.set(repoRootPath)
            outputDir.set(layout.buildDirectory.dir("generated/webAssets/${variant.name}"))
        }
        variant.sources.assets?.addGeneratedSourceDirectory(copyWebAssets) { it.outputDir }
    }
}

dependencies {
    // These versions match Android Gradle plugin 8.5.2 and compileSdk 35.
    // Newer AndroidX releases demand plugin 8.6 or 9.1 and compileSdk 37.
    implementation("androidx.activity:activity-ktx:1.9.0")
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.core:core-splashscreen:1.0.1")
}

abstract class CopyWebAssetsTask : DefaultTask() {
    @get:Input
    abstract val sourceRootPath: Property<String>

    @get:OutputDirectory
    abstract val outputDir: DirectoryProperty

    @TaskAction
    fun run() {
        val root = File(sourceRootPath.get())
        val www = outputDir.get().asFile.resolve("www")
        if (www.exists()) www.deleteRecursively()
        www.mkdirs()
        fun copyFile(file: File, relative: String) {
            if (relative.endsWith(".test.js")) return
            val dest = www.resolve(relative)
            dest.parentFile.mkdirs()
            file.copyTo(dest, overwrite = true)
        }
        fun copyTree(dir: File, prefix: String) {
            if (!dir.isDirectory) return
            dir.walkTopDown().filter { it.isFile }.forEach { file ->
                val relative = prefix + file.relativeTo(dir).invariantSeparatorsPath
                copyFile(file, relative)
            }
        }
        listOf("index.html", "manifest.webmanifest").forEach { name ->
            val file = root.resolve(name)
            if (file.isFile) copyFile(file, name)
        }
        listOf("css", "js", "fonts", "icons").forEach { name ->
            copyTree(root.resolve(name), "$name/")
        }
    }
}

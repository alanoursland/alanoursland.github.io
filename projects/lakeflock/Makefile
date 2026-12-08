JAVACOMPILE = javac -classpath .:oursland.jar:/ncsu/jdk117/java/lib/classes.zip:swingall.jar
default: all
include .deps
all: $(CLASSES)

.deps: Makefile
	jdeps *.java > .deps


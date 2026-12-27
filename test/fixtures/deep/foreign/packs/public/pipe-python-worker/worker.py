# A worker profile entry. Node cannot import this file, and packstruct must not
# pretend it did: the deep pass reports entry-foreign and leaves execution to
# the host that declared the child.
print("a worker entry is run by its host, not by packstruct")
